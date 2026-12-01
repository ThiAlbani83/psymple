import { randomUUID } from "node:crypto";
import { Router } from "express";
import { getAuth } from "@clerk/express";
import mongoose from "mongoose";
import { FinancialEntry } from "../models/FinancialEntry.js";
import { PatientPackage } from "../models/PatientPackage.js";
import { Patient } from "../models/Patient.js";
import { Appointment } from "../models/Appointment.js";
import { requireApiAuth } from "../middleware/requireApiAuth.js";
import { requireEntitlement } from "../middleware/requireEntitlement.js";
import { Account } from "../models/Account.js";
import { getOrCreateAccount } from "../services/accountService.js";

const router = Router();
router.use(requireApiAuth);
router.use(requireEntitlement);

async function reconcilePackageEntries(ownerId, packages, entries) {
  const created = [];
  let reconciled = [...entries];
  for (const item of packages) {
    const packageEntries = entries.filter(
      (entry) => entry.packageId?.toString() === item.id,
    );
    const recordedPaid = packageEntries
      .filter((entry) => entry.status === "paid")
      .reduce((total, entry) => total + entry.amount, 0);
    const missingPaid = item.paidAmount - recordedPaid;
    const pendingAmount = packageEntries
      .filter((entry) => entry.status === "pending")
      .reduce((total, entry) => total + entry.amount, 0);
    const expectedPending = item.totalAmount - item.paidAmount;

    if (missingPaid > 0) {
      created.push(
        await FinancialEntry.create({
          ownerId,
          patientId: item.patientId,
          packageId: item._id,
          description: `Pagamento do pacote: ${item.name}`,
          kind: "package",
          amount: missingPaid,
          dueDate: item.purchasedAt,
          status: "paid",
          paidAt: new Date(`${item.purchasedAt}T12:00:00`),
        }),
      );
    }
    if (pendingAmount !== expectedPending) {
      await FinancialEntry.deleteMany({
        ownerId,
        packageId: item._id,
        status: "pending",
      });
      reconciled = reconciled.filter(
        (entry) =>
          !(
            entry.packageId?.toString() === item.id &&
            entry.status === "pending"
          ),
      );
      if (expectedPending > 0) {
        created.push(
          await FinancialEntry.create({
            ownerId,
            patientId: item.patientId,
            packageId: item._id,
            description: `Saldo pendente do pacote: ${item.name}`,
            kind: "package",
            amount: expectedPending,
            dueDate: item.purchasedAt,
          }),
        );
      }
    }
  }
  return [...reconciled, ...created];
}

router.get("/", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const month = /^\d{4}-\d{2}$/.test(request.query.month)
      ? request.query.month
      : new Date().toISOString().slice(0, 7);
    const from = `${month}-01`;
    const nextMonth = new Date(`${from}T12:00:00Z`);
    nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
    const to = nextMonth.toISOString().slice(0, 10);
    const [entries, packages, appointments, account] = await Promise.all([
      FinancialEntry.find({ ownerId: userId }).sort({ dueDate: -1 }),
      PatientPackage.find({
        ownerId: userId,
        status: { $in: ["active", "completed"] },
      }).sort({ createdAt: -1 }),
      Appointment.find({
        ownerId: userId,
        kind: "appointment",
        date: { $gte: from, $lt: to },
        status: "Agendado",
        feeAmount: { $gt: 0 },
      }),
      Account.findOne({ ownerId: userId }).select("pixKey pixRecipientName"),
    ]);
    const reconciledEntries = await reconcilePackageEntries(
      userId,
      packages,
      entries,
    );
    const monthEntries = reconciledEntries.filter((entry) => entry.dueDate >= from && entry.dueDate < to);
    const received = monthEntries
      .filter((entry) => entry.status === "paid")
      .reduce((total, entry) => total + entry.amount, 0);
    const pending = reconciledEntries
      .filter((entry) => entry.status === "pending")
      .reduce((total, entry) => total + entry.amount, 0);
    const forecast = received + monthEntries
      .filter((entry) => entry.status === "pending")
      .reduce((total, entry) => total + entry.amount, 0)
      + appointments
        .filter((item) => !reconciledEntries.some((entry) => entry.appointmentId?.toString() === item.id))
        .reduce((total, item) => total + item.feeAmount, 0);
    response.json({
      month,
      received,
      pending,
      forecast,
      entries: reconciledEntries.sort((first, second) =>
        second.dueDate.localeCompare(first.dueDate),
      ),
      packages,
      pix: {
        key: account?.pixKey || "",
        recipientName: account?.pixRecipientName || "",
      },
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/settings", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const pixKey = String(request.body.pixKey || request.body.key || "").trim();
    const pixRecipientName = String(
      request.body.pixRecipientName || request.body.recipientName || "",
    ).trim();
    if (pixKey.length > 300 || pixRecipientName.length > 120) {
      return response.status(400).json({
        error: "A chave Pix ou o nome informado é muito longo.",
      });
    }
    const account = await getOrCreateAccount(userId);
    account.pixKey = pixKey;
    account.pixRecipientName = pixRecipientName;
    await account.save();
    response.json({
      key: account.pixKey,
      recipientName: account.pixRecipientName,
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/professional-profile", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const account = await getOrCreateAccount(userId);
    account.professionalName = String(request.body.name || "").trim();
    account.professionalRegistration = String(
      request.body.registration || "",
    ).trim();
    account.professionalDocument = String(
      request.body.document || "",
    ).trim();
    account.professionalAddress = String(request.body.address || "").trim();
    await account.save();
    response.json({
      name: account.professionalName,
      registration: account.professionalRegistration,
      document: account.professionalDocument,
      address: account.professionalAddress,
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response
        .status(400)
        .json({ error: "Dados profissionais inválidos." });
    }
    next(error);
  }
});

router.get("/professional-profile", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const account = await getOrCreateAccount(userId);
    response.json({
      name: account.professionalName,
      registration: account.professionalRegistration,
      document: account.professionalDocument,
      address: account.professionalAddress,
    });
  } catch (error) {
    next(error);
  }
});

router.delete("/entries/:entryId", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const entry = await FinancialEntry.findOne({
      _id: request.params.entryId,
      ownerId: userId,
    });
    if (!entry) {
      return response.status(404).json({ error: "Lançamento não encontrado." });
    }
    if (entry.status === "paid") {
      return response.status(409).json({
        error: "Reverta um pagamento para pendente antes de excluir o lançamento.",
      });
    }

    if (entry.appointmentId) {
      await Appointment.updateOne(
        { _id: entry.appointmentId, ownerId: userId },
        { feeAmount: 0, cancellationCharge: 0 },
      );
    }
    await entry.deleteOne();
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.get("/packages", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const query = { ownerId: userId, status: "active" };
    if (request.query.patientId) {
      query.patientId = request.query.patientId;
    }
    const packages = await PatientPackage.find(query).sort({ createdAt: -1 });
    response.json(packages);
  } catch (error) {
    next(error);
  }
});

router.post("/packages", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const sessionsTotal = Number(request.body.sessionsTotal);
    const totalAmount = Number(request.body.totalAmount);
    const paidAmount = Number(request.body.paidAmount || 0);
    if (
      !Number.isFinite(totalAmount) ||
      totalAmount < 0 ||
      !Number.isFinite(paidAmount) ||
      paidAmount < 0 ||
      paidAmount > totalAmount ||
      !Number.isInteger(sessionsTotal) ||
      sessionsTotal < 1
    ) {
      return response.status(400).json({
        error: "Revise a quantidade de sessões e os valores do pacote.",
      });
    }
    const patient = await Patient.findOne({
      _id: request.body.patientId,
      ownerId: userId,
    });
    if (!patient) return response.status(404).json({ error: "Paciente não encontrado." });
    const item = await PatientPackage.create({
      ownerId: userId,
      patientId: patient._id,
      name: String(request.body.name || "Pacote de sessões").trim(),
      sessionsTotal,
      totalAmount,
      paidAmount,
      purchasedAt: String(request.body.purchasedAt || new Date().toISOString().slice(0, 10)),
      validUntil: String(request.body.validUntil || ""),
    });
    if (item.paidAmount > 0) {
      await FinancialEntry.create({
        ownerId: userId,
        patientId: patient._id,
        packageId: item._id,
        description: `Pagamento do pacote: ${item.name}`,
        kind: "package",
        amount: item.paidAmount,
        dueDate: item.purchasedAt,
        status: "paid",
        paidAt: new Date(`${item.purchasedAt}T12:00:00`),
      });
    }
    const outstanding = item.totalAmount - item.paidAmount;
    if (outstanding > 0) {
      await FinancialEntry.create({
        ownerId: userId,
        patientId: patient._id,
        packageId: item._id,
        description: `Pacote: ${item.name}`,
        kind: "package",
        amount: outstanding,
        dueDate: item.purchasedAt,
      });
    }
    response.status(201).json(item);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({ error: "Dados do pacote inválidos." });
    }
    next(error);
  }
});

router.patch("/packages/:packageId", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const item = await PatientPackage.findOne({
      _id: request.params.packageId,
      ownerId: userId,
    });
    if (!item) {
      return response.status(404).json({ error: "Pacote não encontrado." });
    }

    const sessionsTotal = Number(request.body.sessionsTotal);
    const totalAmount = Number(request.body.totalAmount);
    const paidAmount = Number(request.body.paidAmount);
    if (
      !Number.isInteger(sessionsTotal) ||
      sessionsTotal < item.sessionsUsed ||
      !Number.isFinite(totalAmount) ||
      totalAmount < 0 ||
      !Number.isFinite(paidAmount) ||
      paidAmount < 0 ||
      paidAmount > totalAmount
    ) {
      return response.status(400).json({
        error:
          "Não reduza o pacote abaixo das sessões usadas ou dos valores pagos.",
      });
    }
    const packageEntries = await FinancialEntry.find({
      ownerId: userId,
      packageId: item._id,
    });
    const recordedPaid = packageEntries
      .filter((entry) => entry.status === "paid")
      .reduce((total, entry) => total + entry.amount, 0);
    if (paidAmount < recordedPaid) {
      return response.status(409).json({
        error:
          "O valor pago não pode ser menor que os recebimentos já registrados. Reverta os lançamentos pagos primeiro.",
      });
    }

    item.name = String(request.body.name || item.name).trim();
    item.sessionsTotal = sessionsTotal;
    item.totalAmount = totalAmount;
    item.paidAmount = paidAmount;
    item.purchasedAt = String(request.body.purchasedAt || item.purchasedAt);
    item.validUntil = String(request.body.validUntil || "");
    item.status =
      item.sessionsUsed >= item.sessionsTotal ? "completed" : "active";
    await item.save();

    await reconcilePackageEntries(userId, [item], packageEntries);
    response.json(item);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({ error: "Dados do pacote inválidos." });
    }
    next(error);
  }
});

router.delete("/packages/:packageId", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const item = await PatientPackage.findOne({
      _id: request.params.packageId,
      ownerId: userId,
    });
    if (!item) {
      return response.status(404).json({ error: "Pacote não encontrado." });
    }
    const linkedAppointment = await Appointment.exists({
      ownerId: userId,
      packageId: item._id,
    });
    if (linkedAppointment) {
      return response.status(409).json({
        error:
          "Este pacote possui agendamentos vinculados e não pode ser excluído.",
      });
    }
    const paidPackageEntry = await FinancialEntry.exists({
      ownerId: userId,
      packageId: item._id,
      status: "paid",
    });
    if (paidPackageEntry) {
      return response.status(409).json({
        error:
          "Este pacote possui pagamento recebido. Reverta o lançamento antes de excluí-lo.",
      });
    }
    await FinancialEntry.deleteMany({
      ownerId: userId,
      packageId: item._id,
      status: { $ne: "paid" },
    });
    await item.deleteOne();
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.patch("/entries/:entryId", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const status = String(request.body.status || "");
    if (!["paid", "pending", "waived"].includes(status)) {
      return response.status(400).json({ error: "Situação de pagamento inválida." });
    }
    const update = {
      status,
      paymentMethod: String(request.body.paymentMethod || "").trim(),
      paidAt: status === "paid" ? new Date() : null,
    };
    if (status === "paid") {
      update.receiptNumber = `REC-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;
    }
    const existing = await FinancialEntry.findOne({
      _id: request.params.entryId,
      ownerId: userId,
    });
    if (!existing) {
      return response.status(404).json({ error: "Lançamento não encontrado." });
    }
    const entry = await FinancialEntry.findOneAndUpdate(
      { _id: existing._id, ownerId: userId },
      update,
      { new: true, runValidators: true },
    );
    if (!entry) return response.status(404).json({ error: "Lançamento não encontrado." });
    if (entry.packageId) {
      const item = await PatientPackage.findById(entry.packageId);
      if (item) {
        if (status === "paid" && existing.status !== "paid") {
          item.paidAmount += entry.amount;
        } else if (status !== "paid" && existing.status === "paid") {
          item.paidAmount -= entry.amount;
        }
        item.paidAmount = Math.max(0, Math.min(item.totalAmount, item.paidAmount));
        await item.save();
      }
    }
    response.json(entry);
  } catch (error) {
    next(error);
  }
});

router.get("/receipt/:entryId", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const entry = await FinancialEntry.findOne({
      _id: request.params.entryId,
      ownerId: userId,
      status: "paid",
    });
    if (!entry) return response.status(404).json({ error: "Pagamento não encontrado." });
    const patient = await Patient.findOne({ _id: entry.patientId, ownerId: userId });
    response.json({
      receiptNumber: entry.receiptNumber,
      issuedAt: entry.paidAt,
      amount: entry.amount,
      paymentMethod: entry.paymentMethod,
      description: entry.description,
      patient: patient?.name || "Paciente",
    });
  } catch (error) {
    next(error);
  }
});

export default router;
