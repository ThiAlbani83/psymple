import { Router } from "express";
import { randomUUID } from "node:crypto";
import { getAuth } from "@clerk/express";
import mongoose from "mongoose";
import { Appointment } from "../models/Appointment.js";
import { Patient } from "../models/Patient.js";
import { Session } from "../models/Session.js";
import { Communication } from "../models/Communication.js";
import { FinancialEntry } from "../models/FinancialEntry.js";
import { PatientPackage } from "../models/PatientPackage.js";
import { requireApiAuth } from "../middleware/requireApiAuth.js";
import { requireEntitlement } from "../middleware/requireEntitlement.js";
import {
  getWhatsAppDraft,
  openManualReminder,
} from "../services/notificationService.js";

const router = Router();

router.use(requireApiAuth);
router.use(requireEntitlement);

router.get("/", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const query = { ownerId: userId };

    if (request.query.from) {
      query.date = { ...query.date, $gte: request.query.from };
    }

    if (request.query.to) {
      query.date = { ...query.date, $lte: request.query.to };
    }

    const appointments = await Appointment.find(query).sort({
      date: 1,
      time: 1,
    });

    response.json(appointments);
  } catch (error) {
    next(error);
  }
});

router.post("/", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const patientId = String(request.body.patientId || "");
    const date = String(request.body.date || "");
    const time = String(request.body.time || "");

    if (
      !mongoose.isValidObjectId(patientId) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
    ) {
      return response.status(400).json({
        error: "Selecione um paciente, uma data e um horário válidos.",
      });
    }

    const patient = await Patient.findOne({
      _id: patientId,
      ownerId: userId,
    });

    if (!patient) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }
    if (patient.status === "Inativo") {
      return response.status(409).json({
        error: "Reative o paciente antes de criar um novo agendamento.",
      });
    }
    if (request.body.reminderEnabled && !patient.whatsappConsent) {
      return response.status(409).json({
        error:
          "Registre o consentimento do paciente para WhatsApp antes de ativar lembretes.",
      });
    }
    const feeAmount = Number(request.body.feeAmount || 0);
    const cancellationCharge = Number(request.body.cancellationCharge || 0);
    if (
      !Number.isFinite(feeAmount) ||
      feeAmount < 0 ||
      !Number.isFinite(cancellationCharge) ||
      cancellationCharge < 0
    ) {
      return response.status(400).json({ error: "Valores financeiros inválidos." });
    }

    let packageItem = null;
    if (request.body.packageId) {
      packageItem = await PatientPackage.findOne({
        _id: request.body.packageId,
        ownerId: userId,
        patientId,
        status: "active",
      });
      if (!packageItem || packageItem.sessionsUsed >= packageItem.sessionsTotal) {
        return response.status(409).json({ error: "Pacote indisponível ou sem sessões." });
      }
    }

    const appointment = await Appointment.create({
      ownerId: userId,
      patientId,
      date,
      time,
      modality: request.body.modality || patient.modality,
      notes:
        String(request.body.notes || "").trim() || "Consulta psicológica",
      onlineMeetingUrl: String(request.body.onlineMeetingUrl || "").trim(),
      reminderEnabled: Boolean(request.body.reminderEnabled),
      reminderChannel: "whatsapp",
      confirmationToken: randomUUID(),
      feeAmount: packageItem ? 0 : feeAmount,
      cancellationCharge,
      packageId: packageItem?._id || null,
    });
    if (packageItem) {
      packageItem.sessionsUsed += 1;
      packageItem.status =
        packageItem.sessionsUsed >= packageItem.sessionsTotal
          ? "completed"
          : "active";
      await packageItem.save();
    }
    if (appointment.feeAmount > 0) {
      await FinancialEntry.create({
        ownerId: userId,
        patientId,
        appointmentId: appointment._id,
        description: `Sessão em ${appointment.date} às ${appointment.time}`,
        kind: "session",
        amount: appointment.feeAmount,
        dueDate: appointment.date,
      });
    }

    return response.status(201).json(appointment);
  } catch (error) {
    if (error?.code === 11000) {
      return response
        .status(409)
        .json({ error: "Já existe um agendamento neste horário." });
    }

    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({
        error: "Dados do agendamento inválidos.",
      });
    }

    return next(error);
  }
});

router.patch("/:appointmentId/reminders", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.appointmentId)) {
      return response.status(404).json({ error: "Agendamento não encontrado." });
    }

    const channel = String(request.body.channel || "");
    if (channel !== "whatsapp") {
      return response.status(400).json({ error: "Canal de comunicação inválido." });
    }

    const { userId } = getAuth(request);
    const ownedAppointment = await Appointment.findOne({
      _id: request.params.appointmentId,
      ownerId: userId,
    });
    if (!ownedAppointment) {
      return response.status(404).json({ error: "Agendamento não encontrado." });
    }
    if (request.body.enabled) {
      const patient = await Patient.findOne({
        _id: ownedAppointment.patientId,
        ownerId: userId,
      });
      if (!patient?.whatsappConsent) {
        return response.status(409).json({
          error:
            "Registre o consentimento do paciente para WhatsApp antes de ativar lembretes.",
        });
      }
    }
    const appointment = await Appointment.findOneAndUpdate(
      { _id: request.params.appointmentId, ownerId: userId },
      {
        reminderEnabled: Boolean(request.body.enabled),
        reminderChannel: channel,
        onlineMeetingUrl: String(request.body.onlineMeetingUrl || "").trim(),
      },
      { new: true, runValidators: true },
    );

    if (!appointment) {
      return response.status(404).json({ error: "Agendamento não encontrado." });
    }

    return response.json(appointment);
  } catch (error) {
    return next(error);
  }
});

router.get("/:appointmentId/communications", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.appointmentId)) {
      return response.status(404).json({ error: "Agendamento não encontrado." });
    }

    const { userId } = getAuth(request);
    const appointment = await Appointment.exists({
      _id: request.params.appointmentId,
      ownerId: userId,
    });
    if (!appointment) {
      return response.status(404).json({ error: "Agendamento não encontrado." });
    }

    const communications = await Communication.find({
      ownerId: userId,
      appointmentId: request.params.appointmentId,
    }).sort({ createdAt: -1 });
    return response.json(communications);
  } catch (error) {
    return next(error);
  }
});

router.post("/:appointmentId/communications", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.appointmentId)) {
      return response.status(404).json({ error: "Agendamento não encontrado." });
    }

    const { userId } = getAuth(request);
    const appointment = await Appointment.findOne({
      _id: request.params.appointmentId,
      ownerId: userId,
    }).select("+confirmationToken");
    if (!appointment) {
      return response.status(404).json({ error: "Agendamento não encontrado." });
    }
    if (!appointment.reminderEnabled) {
      return response.status(409).json({ error: "Ative os lembretes antes de enviar." });
    }

    const communication = await openManualReminder(appointment);
    if (!communication) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }
    return response.status(201).json(communication);
  } catch (error) {
    return next(error);
  }
});

router.get("/:appointmentId/whatsapp-draft", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.appointmentId)) {
      return response.status(404).json({ error: "Agendamento não encontrado." });
    }

    const { userId } = getAuth(request);
    const appointment = await Appointment.findOne({
      _id: request.params.appointmentId,
      ownerId: userId,
    }).select("+confirmationToken");
    if (!appointment) {
      return response.status(404).json({ error: "Agendamento não encontrado." });
    }
    if (!appointment.reminderEnabled) {
      return response.status(409).json({ error: "Ative os lembretes antes de preparar a mensagem." });
    }

    const draft = await getWhatsAppDraft(appointment);
    if (!draft) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }
    return response.json(draft);
  } catch (error) {
    if (
      error instanceof Error &&
      /consentimento|telefone/.test(error.message)
    ) {
      return response.status(409).json({ error: error.message });
    }
    return next(error);
  }
});

router.patch("/:appointmentId/status", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.appointmentId)) {
      return response
        .status(404)
        .json({ error: "Agendamento não encontrado." });
    }

    const status = String(request.body.status || "");

    if (!["Agendado", "Realizado", "Falta", "Cancelado"].includes(status)) {
      return response.status(400).json({ error: "Status inválido." });
    }

    const { userId } = getAuth(request);
    const previousAppointment = await Appointment.findOne({
      _id: request.params.appointmentId,
      ownerId: userId,
    });
    if (!previousAppointment) {
      return response
        .status(404)
        .json({ error: "Agendamento não encontrado." });
    }
    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: request.params.appointmentId,
        ownerId: userId,
      },
      {
        status,
        completedAt:
          status === "Realizado" || status === "Falta"
            ? new Date()
            : null,
      },
      { new: true, runValidators: true },
    );

    if (!appointment) {
      return response
        .status(404)
        .json({ error: "Agendamento não encontrado." });
    }

    if (appointment.kind === "appointment") {
      if (appointment.packageId) {
        const packageItem = await PatientPackage.findOne({
          _id: appointment.packageId,
          ownerId: userId,
        });
        if (packageItem) {
          const consumedBefore =
            previousAppointment.status === "Agendado" ||
            ["Realizado", "Falta"].includes(previousAppointment.status) ||
            (previousAppointment.status === "Cancelado" &&
              previousAppointment.cancellationCharge > 0);
          const consumedNow =
            status === "Agendado" ||
            ["Realizado", "Falta"].includes(status) ||
            (status === "Cancelado" &&
              appointment.cancellationCharge > 0);
          if (!consumedBefore && consumedNow) {
            packageItem.sessionsUsed = Math.min(
              packageItem.sessionsTotal,
              packageItem.sessionsUsed + 1,
            );
          } else if (consumedBefore && !consumedNow) {
            packageItem.sessionsUsed = Math.max(
              0,
              packageItem.sessionsUsed - 1,
            );
          }
          packageItem.status =
            packageItem.sessionsUsed >= packageItem.sessionsTotal
              ? "completed"
              : "active";
          await packageItem.save();
        }
      }

      if (status === "Cancelado") {
        const existing = await FinancialEntry.findOne({
          ownerId: userId,
          appointmentId: appointment._id,
          kind: "session",
        });
        if (existing && appointment.cancellationCharge <= 0) {
          existing.status = "waived";
          await existing.save();
        } else if (existing) {
          existing.kind = "cancellation";
          existing.description = `Cancelamento de sessão em ${appointment.date}`;
          existing.amount = appointment.cancellationCharge;
          await existing.save();
        } else if (appointment.cancellationCharge > 0) {
          await FinancialEntry.create({
            ownerId: userId,
            patientId: appointment.patientId,
            appointmentId: appointment._id,
            description: `Cancelamento de sessão em ${appointment.date}`,
            kind: "cancellation",
            amount: appointment.cancellationCharge,
            dueDate: appointment.date,
          });
        }
      } else {
        const cancellation = await FinancialEntry.findOne({
          ownerId: userId,
          appointmentId: appointment._id,
          kind: "cancellation",
        });
        if (cancellation) {
          if (appointment.feeAmount > 0) {
            cancellation.kind = "session";
            cancellation.description = `Sessão em ${appointment.date} às ${appointment.time}`;
            cancellation.amount = appointment.feeAmount;
            cancellation.status = "pending";
            await cancellation.save();
          } else {
            cancellation.status = "waived";
            await cancellation.save();
          }
        }
      }
    }

    if (status !== "Realizado") {
      return response.json(appointment);
    }

    let session = await Session.findOne({
      ownerId: userId,
      patientId: appointment.patientId,
      appointmentId: appointment._id,
    });

    if (!session) {
      const dayStart = new Date(`${appointment.date}T00:00:00.000Z`);
      const nextDay = new Date(dayStart);
      nextDay.setUTCDate(nextDay.getUTCDate() + 1);

      session = await Session.findOne({
        ownerId: userId,
        patientId: appointment.patientId,
        date: { $gte: dayStart, $lt: nextDay },
        time: appointment.time,
        $or: [
          { appointmentId: { $exists: false } },
          { appointmentId: null },
        ],
      });

      if (session) {
        session.appointmentId = appointment._id;
        if (!session.observations) {
          session.observations = appointment.notes;
        }
        await session.save();
      } else {
        try {
          session = await Session.create({
            ownerId: userId,
            patientId: appointment.patientId,
            appointmentId: appointment._id,
            date: `${appointment.date}T12:00:00.000Z`,
            time: appointment.time,
            type: appointment.modality,
            observations: appointment.notes,
            archived: true,
          });
        } catch (error) {
          if (error?.code !== 11000) {
            throw error;
          }

          session = await Session.findOne({
            ownerId: userId,
            appointmentId: appointment._id,
          });
        }
      }
    }

    return response.json({
      ...appointment.toJSON(),
      sessionId: session.id,
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({
        error: "Não foi possível preparar o registro da sessão.",
      });
    }

    return next(error);
  }
});

router.delete("/:appointmentId", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.appointmentId)) {
      return response
        .status(404)
        .json({ error: "Agendamento não encontrado." });
    }

    const { userId } = getAuth(request);
    const appointment = await Appointment.findOneAndDelete({
      _id: request.params.appointmentId,
      ownerId: userId,
    });

    if (!appointment) {
      return response
        .status(404)
        .json({ error: "Agendamento não encontrado." });
    }
    if (
      appointment.packageId &&
      (appointment.status === "Agendado" ||
        appointment.status === "Realizado" ||
        appointment.status === "Falta" ||
        (appointment.status === "Cancelado" &&
          appointment.cancellationCharge > 0))
    ) {
      const packageItem = await PatientPackage.findById(appointment.packageId);
      if (packageItem) {
        packageItem.sessionsUsed = Math.max(0, packageItem.sessionsUsed - 1);
        packageItem.status =
          packageItem.sessionsUsed >= packageItem.sessionsTotal
            ? "completed"
            : "active";
        await packageItem.save();
      }
    }

    return response.status(204).end();
  } catch (error) {
    return next(error);
  }
});

export default router;
