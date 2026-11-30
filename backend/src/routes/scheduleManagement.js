import { randomUUID } from "node:crypto";
import { Router } from "express";
import { getAuth } from "@clerk/express";
import mongoose from "mongoose";
import { Appointment } from "../models/Appointment.js";
import { AppointmentSeries } from "../models/AppointmentSeries.js";
import { Patient } from "../models/Patient.js";
import { WaitlistEntry } from "../models/WaitlistEntry.js";
import { PatientPackage } from "../models/PatientPackage.js";
import { FinancialEntry } from "../models/FinancialEntry.js";
import { requireApiAuth } from "../middleware/requireApiAuth.js";
import { requireEntitlement } from "../middleware/requireEntitlement.js";

const router = Router();

router.use(requireApiAuth);
router.use(requireEntitlement);

function validDate(value) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T12:00:00Z`))
  );
}

function validTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function dateValue(date) {
  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function occurrenceDates(startDate, frequency, count) {
  const dates = [];
  const current = new Date(`${startDate}T12:00:00Z`);
  for (let index = 0; index < count; index += 1) {
    const next = new Date(current);
    if (frequency === "monthly") {
      const startDay = current.getUTCDate();
      next.setUTCMonth(current.getUTCMonth() + index, 1);
      const lastDay = new Date(
        Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0),
      ).getUTCDate();
      next.setUTCDate(Math.min(startDay, lastDay));
    } else {
      next.setUTCDate(
        current.getUTCDate() + index * (frequency === "biweekly" ? 14 : 7),
      );
    }
    dates.push(dateValue(next));
  }
  return dates;
}

async function findConflicts(ownerId, slots) {
  return Appointment.find({
    ownerId,
    status: "Agendado",
    $or: slots.map(({ date, time }) => ({ date, time })),
  });
}

router.post("/series", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const patientId = String(request.body.patientId || "");
    const startDate = String(request.body.startDate || "");
    const time = String(request.body.time || "");
    const frequency = String(request.body.frequency || "");
    const count = Math.trunc(Number(request.body.count));

    if (
      !mongoose.isValidObjectId(patientId) ||
      !validDate(startDate) ||
      !validTime(time) ||
      !["weekly", "biweekly", "monthly"].includes(frequency) ||
      count < 2 ||
      count > 52
    ) {
      return response.status(400).json({
        error: "Informe paciente, início, horário, frequência e de 2 a 52 ocorrências.",
      });
    }

    const patient = await Patient.findOne({ _id: patientId, ownerId: userId });
    if (!patient) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }
    if (patient.status === "Inativo") {
      return response.status(409).json({
        error: "Reative o paciente antes de criar sessões recorrentes.",
      });
    }
    let packageItem = null;
    if (request.body.packageId) {
      packageItem = await PatientPackage.findOne({
        _id: request.body.packageId,
        ownerId: userId,
        patientId,
        status: "active",
      });
      if (!packageItem) {
        return response.status(409).json({ error: "Pacote indisponível." });
      }
      const remaining = packageItem.sessionsTotal - packageItem.sessionsUsed;
      if (count > remaining) {
        return response.status(409).json({
          error: `O pacote possui apenas ${remaining} sessão${
            remaining === 1 ? "" : "ões"
          } restante${remaining === 1 ? "" : "s"}.`,
        });
      }
    }
    const feeAmount = Number(request.body.feeAmount || 0);
    if (!Number.isFinite(feeAmount) || feeAmount < 0) {
      return response
        .status(400)
        .json({ error: "Valor financeiro da série inválido." });
    }

    const dates = occurrenceDates(startDate, frequency, count);
    const slots = dates.map((date) => ({ date, time }));
    const conflicts = await findConflicts(userId, slots);
    if (conflicts.length) {
      return response.status(409).json({
        error: "Há conflitos nos horários selecionados.",
        conflicts: conflicts.map((item) => ({
          date: item.date,
          time: item.time,
          kind: item.kind,
        })),
      });
    }

    const series = await AppointmentSeries.create({
      ownerId: userId,
      patientId,
      frequency,
      time,
      modality: request.body.modality || patient.modality,
    });

    try {
      const appointments = await Appointment.insertMany(
        dates.map((date) => ({
          ownerId: userId,
          patientId,
          seriesId: series._id,
          date,
          time,
          modality: request.body.modality || patient.modality,
          notes: String(request.body.notes || "").trim() || "Sessão recorrente",
          reminderEnabled:
            Boolean(request.body.reminderEnabled) && patient.whatsappConsent,
          reminderChannel: "whatsapp",
          confirmationToken: randomUUID(),
          feeAmount: packageItem ? 0 : feeAmount,
          packageId: packageItem?._id || null,
        })),
        { ordered: true },
      );
      if (!packageItem && feeAmount > 0) {
        await FinancialEntry.insertMany(
          appointments.map((appointment) => ({
            ownerId: userId,
            patientId,
            appointmentId: appointment._id,
            description: `Sessão recorrente em ${appointment.date} às ${appointment.time}`,
            kind: "session",
            amount: feeAmount,
            dueDate: appointment.date,
          })),
        );
      }
      if (packageItem) {
        packageItem.sessionsUsed += count;
        packageItem.status =
          packageItem.sessionsUsed >= packageItem.sessionsTotal
            ? "completed"
            : "active";
        await packageItem.save();
      }
      return response.status(201).json({
        series: series.toJSON(),
        appointments,
      });
    } catch (error) {
      await Appointment.deleteMany({ ownerId: userId, seriesId: series._id });
      await AppointmentSeries.deleteOne({ _id: series._id });
      if (error?.code === 11000) {
        return response.status(409).json({
          error: "Um dos horários foi ocupado durante a criação da série.",
        });
      }
      throw error;
    }
  } catch (error) {
    return next(error);
  }
});

router.get("/series", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const series = await AppointmentSeries.find({ ownerId: userId }).sort({
      createdAt: -1,
    });
    response.json(series);
  } catch (error) {
    next(error);
  }
});

router.patch("/series/:seriesId", async (request, response, next) => {
  try {
    const paused = Boolean(request.body.paused);
    const pausedFrom = validDate(request.body.pausedFrom)
      ? request.body.pausedFrom
      : "";
    const pausedUntil = validDate(request.body.pausedUntil)
      ? request.body.pausedUntil
      : "";
    const { userId } = getAuth(request);
    const existingSeries = await AppointmentSeries.findOne({
      _id: request.params.seriesId,
      ownerId: userId,
    });
    if (!existingSeries) {
      return response.status(404).json({ error: "Série não encontrada." });
    }
    const series = await AppointmentSeries.findOneAndUpdate(
      { _id: request.params.seriesId, ownerId: userId },
      { paused, pausedFrom, pausedUntil },
      { new: true },
    );
    if (!series) {
      return response.status(404).json({ error: "Série não encontrada." });
    }

    const range = {};
    if (pausedFrom) range.$gte = pausedFrom;
    if (pausedUntil) range.$lte = pausedUntil;
    if (paused) {
      await Appointment.updateMany(
        {
          ownerId: userId,
          seriesId: series._id,
          status: "Agendado",
          ...(Object.keys(range).length ? { date: range } : {}),
        },
        { status: "Cancelado", pausedBySeries: true },
      );
    } else {
      const resumeRange = {};
      if (existingSeries.pausedFrom) {
        resumeRange.$gte = existingSeries.pausedFrom;
      }
      if (existingSeries.pausedUntil) {
        resumeRange.$lte = existingSeries.pausedUntil;
      }
      const pausedAppointments = await Appointment.find({
        ownerId: userId,
        seriesId: series._id,
        status: "Cancelado",
        pausedBySeries: true,
        ...(Object.keys(resumeRange).length ? { date: resumeRange } : {}),
      });
      const conflicts = await findConflicts(
        userId,
        pausedAppointments.map((appointment) => ({
          date: appointment.date,
          time: appointment.time,
        })),
      );
      if (conflicts.length) {
        return response.status(409).json({
          error: "Alguns horários da série foram ocupados durante a pausa.",
          conflicts: conflicts.map((item) => ({
            date: item.date,
            time: item.time,
          })),
        });
      }
      await Appointment.updateMany(
        {
          ownerId: userId,
          seriesId: series._id,
          status: "Cancelado",
          pausedBySeries: true,
          ...(Object.keys(resumeRange).length ? { date: resumeRange } : {}),
        },
        { status: "Agendado", pausedBySeries: false },
      );
    }
    response.json(series);
  } catch (error) {
    next(error);
  }
});

router.post("/blocks", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const date = String(request.body.date || "");
    const time = String(request.body.time || "");
    if (!validDate(date) || !validTime(time)) {
      return response.status(400).json({ error: "Data e horário inválidos." });
    }
    const conflicts = await findConflicts(userId, [{ date, time }]);
    if (conflicts.length) {
      return response.status(409).json({ error: "Este horário já está ocupado." });
    }

    const block = await Appointment.create({
      ownerId: userId,
      kind: "block",
      title: String(request.body.title || "Horário bloqueado").trim(),
      date,
      time,
      modality: "Presencial",
      notes: String(request.body.notes || "").trim(),
      status: "Agendado",
    });
    response.status(201).json(block);
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ error: "Este horário já está ocupado." });
    }
    next(error);
  }
});

router.get("/waitlist", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const entries = await WaitlistEntry.find({
      ownerId: userId,
      status: { $ne: "removed" },
    }).sort({ createdAt: 1 });
    response.json(entries);
  } catch (error) {
    next(error);
  }
});

router.post("/waitlist", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const patientId = String(request.body.patientId || "");
    const patient = await Patient.findOne({ _id: patientId, ownerId: userId });
    if (!patient) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }
    const entry = await WaitlistEntry.create({
      ownerId: userId,
      patientId,
      preferredDays: Array.isArray(request.body.preferredDays)
        ? [...new Set(request.body.preferredDays.map(Number))]
        : [],
      preferredPeriod: request.body.preferredPeriod || "any",
      modality: request.body.modality || "Qualquer",
      notes: String(request.body.notes || "").trim(),
    });
    response.status(201).json(entry);
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({
        error: "Este paciente já está na lista de espera.",
      });
    }
    next(error);
  }
});

router.get("/availability/:waitlistId", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const entry = await WaitlistEntry.findOne({
      _id: request.params.waitlistId,
      ownerId: userId,
    });
    if (!entry) {
      return response.status(404).json({ error: "Entrada não encontrada." });
    }

    const from = validDate(request.query.from)
      ? request.query.from
      : new Date().toISOString().slice(0, 10);
    const until = validDate(request.query.until) ? request.query.until : "";
    const occupied = await Appointment.find({
      ownerId: userId,
      date: { $gte: from, ...(until ? { $lte: until } : {}) },
      status: "Agendado",
    });
    const occupiedKeys = new Set(
      occupied.map((appointment) => `${appointment.date}:${appointment.time}`),
    );
    const suggestions = [];
    const start = new Date(`${from}T12:00:00Z`);
    for (let offset = 0; offset < 14 && suggestions.length < 8; offset += 1) {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + offset);
      const day = date.getUTCDay();
      if (entry.preferredDays.length && !entry.preferredDays.includes(day)) {
        continue;
      }
      for (const time of ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "18:00"]) {
        const hour = Number(time.slice(0, 2));
        const period =
          hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
        if (
          entry.preferredPeriod !== "any" &&
          period !== entry.preferredPeriod
        ) {
          continue;
        }
        const value = dateValue(date);
        if (!occupiedKeys.has(`${value}:${time}`)) {
          suggestions.push({ date: value, time });
        }
      }
    }
    response.json(suggestions.slice(0, 8));
  } catch (error) {
    next(error);
  }
});

router.post("/waitlist/:entryId/schedule", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const entry = await WaitlistEntry.findOne({
      _id: request.params.entryId,
      ownerId: userId,
      status: { $in: ["waiting", "offered"] },
    });
    if (!entry) {
      return response.status(404).json({ error: "Entrada não encontrada." });
    }
    const patient = await Patient.findOne({
      _id: entry.patientId,
      ownerId: userId,
    });
    if (!patient) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }

    const appointment = await Appointment.create({
      ownerId: userId,
      patientId: entry.patientId,
      date: request.body.date,
      time: request.body.time,
      modality:
        entry.modality === "Qualquer"
          ? patient.modality
          : entry.modality,
      notes: "Paciente agendado pela lista de espera",
      reminderEnabled: patient.whatsappConsent,
      reminderChannel: "whatsapp",
      confirmationToken: randomUUID(),
    });
    entry.status = "scheduled";
    entry.offeredAppointmentId = appointment._id;
    await entry.save();
    response.status(201).json({ entry, appointment });
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ error: "Este horário já foi ocupado." });
    }
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({ error: "Data ou horário inválidos." });
    }
    next(error);
  }
});

router.delete("/waitlist/:entryId", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const entry = await WaitlistEntry.findOneAndUpdate(
      { _id: request.params.entryId, ownerId: userId },
      { status: "removed" },
      { new: true },
    );
    if (!entry) {
      return response.status(404).json({ error: "Entrada não encontrada." });
    }
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
