import { Router } from "express";
import { getAuth } from "@clerk/express";
import { Account } from "../models/Account.js";
import { Appointment } from "../models/Appointment.js";
import { FinancialEntry } from "../models/FinancialEntry.js";
import { Patient } from "../models/Patient.js";
import { PatientPackage } from "../models/PatientPackage.js";
import { MedicalRecord } from "../models/MedicalRecord.js";
import { Session } from "../models/Session.js";
import { Anamnesis } from "../models/Anamnesis.js";
import { requireApiAuth } from "../middleware/requireApiAuth.js";
import { requireEntitlement } from "../middleware/requireEntitlement.js";

const router = Router();
router.use(requireApiAuth);
router.use(requireEntitlement);

router.get("/finance", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const month = /^\d{4}-\d{2}$/.test(request.query.month)
      ? request.query.month
      : new Date().toISOString().slice(0, 7);
    const from = `${month}-01`;
    const nextMonth = new Date(`${from}T12:00:00Z`);
    nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
    const to = nextMonth.toISOString().slice(0, 10);
    const [entries, patients, packages, account] = await Promise.all([
      FinancialEntry.find({
        ownerId: userId,
        dueDate: { $gte: from, $lt: to },
      }).sort({ dueDate: 1 }),
      Patient.find({ ownerId: userId }),
      PatientPackage.find({
        ownerId: userId,
        createdAt: { $gte: from, $lt: to },
      }),
      Account.findOne({ ownerId: userId }),
    ]);
    const patientNames = new Map(
      patients.map((patient) => [patient.id, patient.name]),
    );
    const normalized = entries.map((entry) => ({
      ...entry.toJSON(),
      patientName: patientNames.get(entry.patientId.toString()) || "Paciente",
    }));
    response.json({
      month,
      generatedAt: new Date(),
      professional: {
        name: account?.professionalName || "",
        registration: account?.professionalRegistration || "",
        document: account?.professionalDocument || "",
        address: account?.professionalAddress || "",
      },
      totals: {
        received: normalized
          .filter((entry) => entry.status === "paid")
          .reduce((total, entry) => total + entry.amount, 0),
        pending: normalized
          .filter((entry) => entry.status === "pending")
          .reduce((total, entry) => total + entry.amount, 0),
        waived: normalized
          .filter((entry) => entry.status === "waived")
          .reduce((total, entry) => total + entry.amount, 0),
        packages: packages.reduce((total, item) => total + item.totalAmount, 0),
      },
      byPaymentMethod: Object.entries(
        normalized
          .filter((entry) => entry.status === "paid")
          .reduce((methods, entry) => {
            const method = entry.paymentMethod || "Não informado";
            methods[method] = (methods[method] || 0) + entry.amount;
            return methods;
          }, {}),
      ).map(([method, amount]) => ({ method, amount })),
      entries: normalized,
      packages,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/attendance", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const from = String(request.query.from || "");
    const to = String(request.query.to || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      return response.status(400).json({ error: "Informe um período válido." });
    }
    const [appointments, patients] = await Promise.all([
      Appointment.find({
        ownerId: userId,
        kind: "appointment",
        date: { $gte: from, $lte: to },
      }).sort({ date: 1, time: 1 }),
      Patient.find({ ownerId: userId }),
    ]);
    const patientNames = new Map(
      patients.map((patient) => [patient.id, patient.name]),
    );
    const counts = appointments.reduce(
      (result, appointment) => {
        result[appointment.status] =
          (result[appointment.status] || 0) + 1;
        if (appointment.modality === "Online") result.online += 1;
        else result.presential += 1;
        return result;
      },
      { Realizado: 0, Falta: 0, Cancelado: 0, Agendado: 0, online: 0, presential: 0 },
    );
    const attendanceBase = counts.Realizado + counts.Falta;
    response.json({
      from,
      to,
      generatedAt: new Date(),
      totals: {
        ...counts,
        attendanceRate: attendanceBase
          ? Math.round((counts.Realizado / attendanceBase) * 100)
          : null,
      },
      appointments: appointments.map((appointment) => ({
        ...appointment.toJSON(),
        patientName:
          patientNames.get(appointment.patientId?.toString()) || "Paciente",
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.get("/receipt/:entryId", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const [entry, account] = await Promise.all([
      FinancialEntry.findOne({
        _id: request.params.entryId,
        ownerId: userId,
        status: "paid",
      }),
      Account.findOne({ ownerId: userId }),
    ]);
    if (!entry) {
      return response.status(404).json({ error: "Pagamento recebido não encontrado." });
    }
    const patient = await Patient.findOne({
      _id: entry.patientId,
      ownerId: userId,
    });
    response.json({
      receiptNumber: entry.receiptNumber,
      issuedAt: entry.paidAt,
      amount: entry.amount,
      paymentMethod: entry.paymentMethod,
      description: entry.description,
      patientName: patient?.name || "Paciente",
      professional: {
        name: account?.professionalName || "",
        registration: account?.professionalRegistration || "",
        document: account?.professionalDocument || "",
        address: account?.professionalAddress || "",
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get("/patient/:patientId", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const patientId = request.params.patientId;
    const include = new Set(
      String(request.query.include || "")
        .split(",")
        .filter(Boolean),
    );
    const patient = await Patient.findOne({ _id: patientId, ownerId: userId });
    if (!patient) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }
    const [record, sessions, anamneses, account] = await Promise.all([
      MedicalRecord.findOne({ ownerId: userId, patientId }),
      Session.find({ ownerId: userId, patientId }).sort({ date: -1, time: -1 }),
      include.has("anamnesis")
        ? Anamnesis.find({ ownerId: userId, patientId }).sort({ updatedAt: -1 })
        : [],
      Account.findOne({ ownerId: userId }),
    ]);
    const selectedSessions = include.has("all-evolution")
      ? sessions
      : [];
    response.json({
      generatedAt: new Date(),
      patient: include.has("basic")
        ? {
            name: patient.name,
            age: Math.max(
              0,
              new Date().getFullYear() -
                new Date(patient.birthDate).getFullYear(),
            ),
            phone: patient.phone,
            email: patient.email,
            modality: patient.modality,
            status: patient.status,
          }
        : null,
      medicalRecord: {
        chiefComplaint: include.has("complaint")
          ? record?.chiefComplaint || ""
          : undefined,
        treatmentPlan: include.has("plan")
          ? record?.treatmentPlan || ""
          : undefined,
        evolution: include.has("evolution-summary")
          ? record?.evolution || ""
          : undefined,
      },
      goals: include.has("goals") ? record?.therapeuticGoals || [] : [],
      milestones: include.has("milestones") ? record?.milestones || [] : [],
      sessions: selectedSessions.map((session) => ({
        id: session.id,
        date: session.date,
        summary: session.summary,
        interventions: include.has("interventions")
          ? session.interventions
          : undefined,
        observations: include.has("observations")
          ? session.observations
          : undefined,
        plan: include.has("next-steps") ? session.plan : undefined,
        customFields: include.has("custom-fields")
          ? session.customFields
          : undefined,
      })),
      anamneses,
      professional: {
        name: account?.professionalName || "",
        registration: account?.professionalRegistration || "",
        document: account?.professionalDocument || "",
        address: account?.professionalAddress || "",
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get("/evolution/:patientId", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const patientId = request.params.patientId;
    const from = String(request.query.from || "");
    const to = String(request.query.to || "");
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(from) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(to) ||
      from > to
    ) {
      return response.status(400).json({ error: "Período inválido." });
    }
    const [patient, record, sessions] = await Promise.all([
      Patient.findOne({ _id: patientId, ownerId: userId }),
      MedicalRecord.findOne({ ownerId: userId, patientId }),
      Session.find({
        ownerId: userId,
        patientId,
        date: {
          $gte: new Date(`${from}T00:00:00`),
          $lte: new Date(`${to}T23:59:59`),
        },
      }).sort({ date: 1, time: 1 }),
    ]);
    if (!patient) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }
    response.json({
      generatedAt: new Date(),
      patientName: patient.name,
      from,
      to,
      sessions,
      reviews: (record?.therapeuticGoals || []).flatMap((goal) =>
        (goal.reviews || [])
          .filter((review) => review.date >= from && review.date <= to)
          .map((review) => ({
            goal: goal.description,
            indicator: goal.indicator,
            targetValue: goal.targetValue,
            unit: goal.unit,
            ...(review.toObject ? review.toObject() : review),
          })),
      ),
    });
  } catch (error) {
    next(error);
  }
});

router.get("/anamnesis/:patientId", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const patient = await Patient.findOne({
      _id: request.params.patientId,
      ownerId: userId,
    });
    if (!patient) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }
    const query = {
      ownerId: userId,
      patientId: request.params.patientId,
    };
    if (request.query.recordId) query._id = request.query.recordId;
    const [records, account] = await Promise.all([
      Anamnesis.find(query).sort({ updatedAt: -1 }),
      Account.findOne({ ownerId: userId }),
    ]);
    response.json({
      generatedAt: new Date(),
      patientName: patient.name,
      responsible:
        account?.professionalName || "Profissional responsável pelo registro",
      records: records.map((record) => record.toJSON()),
    });
  } catch (error) {
    next(error);
  }
});

router.get("/consultory", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const month = /^\d{4}-\d{2}$/.test(request.query.month)
      ? request.query.month
      : new Date().toISOString().slice(0, 7);
    const start = `${month}-01`;
    const next = new Date(`${start}T12:00:00Z`);
    next.setUTCMonth(next.getUTCMonth() + 1);
    const end = next.toISOString().slice(0, 10);
    const [patients, appointments, packages, pendingEntries, monthAppointments] =
      await Promise.all([
        Patient.find({ ownerId: userId }),
        Appointment.find({ ownerId: userId, kind: "appointment" }).sort({
          date: 1,
        }),
        PatientPackage.find({ ownerId: userId, status: "active" }),
        FinancialEntry.find({
          ownerId: userId,
          status: "pending",
          dueDate: { $gte: start, $lt: end },
        }),
        Appointment.find({
          ownerId: userId,
          kind: "appointment",
          date: { $gte: start, $lt: end },
        }),
      ]);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    const patientStats = patients.map((patient) => {
      const items = appointments.filter(
        (appointment) =>
          appointment.patientId?.toString() === patient.id,
      );
      const completed = items.filter((appointment) =>
        ["Realizado", "Falta"].includes(appointment.status),
      );
      const days =
        completed.length > 1
          ? completed.reduce(
              (sum, appointment, index, list) =>
                index === 0
                  ? 0
                  : sum +
                    Math.round(
                      (new Date(appointment.date) -
                        new Date(list[index - 1].date)) /
                        86_400_000,
                    ),
              0,
            ) /
            (completed.length - 1)
          : null;
      const lastDate = completed.at(-1)?.date;
      const firstDate = completed[0]?.date;
      return {
        id: patient.id,
        name: patient.name,
        status: patient.status,
        sessions: completed.length,
        frequencyDays: days == null ? null : Math.round(days),
        durationDays:
          firstDate && lastDate
            ? Math.max(
                0,
                Math.round(
                  (new Date(lastDate) - new Date(firstDate)) / 86_400_000,
                ),
              )
            : 0,
        absent: Boolean(lastDate && new Date(lastDate) < cutoff),
      };
    });
    response.json({
      generatedAt: new Date(),
      month,
      totals: {
        newPatients: patients.filter(
          (patient) =>
            patient.createdAt.toISOString().slice(0, 7) === month,
        ).length,
        active: patients.filter((patient) => patient.status === "Ativo").length,
        waiting: patients.filter((patient) => patient.status === "Aguardando")
          .length,
        archived: patients.filter((patient) => patient.status === "Inativo").length,
        absent: patientStats.filter((patient) => patient.absent).length,
        revenueForecast:
          pendingEntries.reduce((total, entry) => total + entry.amount, 0) +
          monthAppointments
            .filter((appointment) => appointment.status === "Agendado")
            .reduce(
              (total, appointment) => total + (appointment.feeAmount || 0),
              0,
            ),
      },
      packages: packages
        .filter(
          (item) => item.sessionsTotal - item.sessionsUsed <= 2,
        )
        .map((item) => ({
          id: item.id,
          name: item.name,
          patientName:
            patients.find((patient) => patient.id === item.patientId.toString())
              ?.name || "Paciente",
          remaining: item.sessionsTotal - item.sessionsUsed,
        })),
      patients: patientStats,
    });
  } catch (error) {
    next(error);
  }
});

function csvCell(value) {
  return `"${String(value ?? "")
    .replaceAll('"', '""')
    .replace(/\r?\n/g, " ")}"`;
}

router.get("/fiscal.csv", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const month = /^\d{4}-\d{2}$/.test(request.query.month)
      ? request.query.month
      : new Date().toISOString().slice(0, 7);
    const patients = await Patient.find({ ownerId: userId });
    const patientNames = new Map(
      patients.map((patient) => [patient.id, patient.name]),
    );
    const entries = await FinancialEntry.find({
      ownerId: userId,
      dueDate: new RegExp(`^${month}`),
    }).sort({ dueDate: 1 });
    const rows = [
      [
        "Data",
        "Paciente",
        "Descrição",
        "Tipo",
        "Valor",
        "Status",
        "Forma_pagamento",
        "Recibo",
      ],
      ...entries.map((entry) => [
        entry.dueDate,
        patientNames.get(entry.patientId.toString()) || "Paciente",
        entry.description,
        entry.kind,
        entry.amount.toFixed(2).replace(".", ","),
        entry.status,
        entry.paymentMethod,
        entry.receiptNumber,
      ]),
    ];
    response
      .type("text/csv; charset=utf-8")
      .setHeader(
        "Content-Disposition",
        `attachment; filename="relatorio-fiscal-${month}.csv"`,
      )
      .send(`\uFEFF${rows.map((row) => row.map(csvCell).join(";")).join("\n")}`);
  } catch (error) {
    next(error);
  }
});

export default router;
