import { Router } from "express";
import { getAuth } from "@clerk/express";
import mongoose from "mongoose";
import { requireApiAuth } from "../middleware/requireApiAuth.js";
import { MedicalRecord } from "../models/MedicalRecord.js";
import { Patient } from "../models/Patient.js";
import { Session } from "../models/Session.js";
import { Appointment } from "../models/Appointment.js";

const router = Router({ mergeParams: true });

async function findOwnedPatient(request, response) {
  if (!mongoose.isValidObjectId(request.params.patientId)) {
    response.status(404).json({ error: "Paciente não encontrado." });
    return null;
  }

  const { userId } = getAuth(request);
  const patient = await Patient.findOne({
    _id: request.params.patientId,
    ownerId: userId,
  });

  if (!patient) {
    response.status(404).json({ error: "Paciente não encontrado." });
  }

  return patient;
}

function serializeSession(session) {
  const data = session.toJSON();
  const dateValue = session.date.toISOString().slice(0, 10);
  const [year, month, day] = dateValue.split("-").map(Number);

  return {
    ...data,
    dateValue,
    date: new Date(year, month - 1, day).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
  };
}

function sessionInput(body, fallbackType) {
  const dateValue = String(body.dateValue || "");
  const time = String(body.time || "").trim();
  const type = body.type || fallbackType;

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(dateValue) ||
    Number.isNaN(Date.parse(`${dateValue}T12:00:00.000Z`)) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  ) {
    return null;
  }

  return {
    date: dateValue,
    time,
    type,
    summary: String(body.summary || "").trim(),
    interventions: String(body.interventions || "").trim(),
    observations: String(body.observations || "").trim(),
    plan: String(body.plan || "").trim(),
    archived: true,
  };
}

function medicalRecordInput(body) {
  const input = {};

  for (const field of ["chiefComplaint", "evolution", "treatmentPlan"]) {
    if (Object.hasOwn(body, field)) {
      input[field] = String(body[field] || "").trim();
    }
  }

  if (Array.isArray(body.therapeuticGoals)) {
    input.therapeuticGoals = body.therapeuticGoals.map((goal) => ({
      description: String(goal?.description || "").trim(),
      status: String(goal?.status || "Em andamento"),
      targetDate: String(goal?.targetDate || ""),
    }));
  }

  if (Array.isArray(body.milestones)) {
    input.milestones = body.milestones.map((milestone) => ({
      title: String(milestone?.title || "").trim(),
      description: String(milestone?.description || "").trim(),
      date: String(milestone?.date || ""),
    }));
  }

  return input;
}

router.use(requireApiAuth);
router.use(async (request, response, next) => {
  try {
    request.ownedPatient = await findOwnedPatient(request, response);
    if (request.ownedPatient) {
      next();
    }
  } catch (error) {
    next(error);
  }
});

router.get("/medical-record", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const record = await MedicalRecord.findOne({
      ownerId: userId,
      patientId: request.params.patientId,
    });

    response.json(
      record?.toJSON() || {
        chiefComplaint: "",
        evolution: "",
        treatmentPlan: "",
        therapeuticGoals: [],
        milestones: [],
      },
    );
  } catch (error) {
    next(error);
  }
});

router.put("/medical-record", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const record = await MedicalRecord.findOneAndUpdate(
      { ownerId: userId, patientId: request.params.patientId },
      {
        ownerId: userId,
        patientId: request.params.patientId,
        ...medicalRecordInput(request.body),
      },
      { new: true, upsert: true, runValidators: true },
    );

    response.json(record.toJSON());
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response
        .status(400)
        .json({ error: "Dados do prontuário inválidos." });
    }

    return next(error);
  }
});

router.get("/timeline", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const patientId = request.params.patientId;
    const [record, sessions, appointments] = await Promise.all([
      MedicalRecord.findOne({ ownerId: userId, patientId }),
      Session.find({ ownerId: userId, patientId }).sort({
        date: -1,
        time: -1,
      }),
      Appointment.find({
        ownerId: userId,
        patientId,
        status: { $in: ["Agendado", "Realizado", "Falta", "Cancelado"] },
      }).sort({ date: -1, time: -1 }),
    ]);
    const clinicalEvents = sessions.map((session) => ({
      id: `session-${session.id}`,
      type: "session",
      date: session.date.toISOString().slice(0, 10),
      time: session.time,
      title: "Sessão realizada",
      modality: session.type,
      summary: session.summary,
      observations: session.observations,
      interventions: session.interventions,
      nextSteps: session.plan,
    }));

    for (const appointment of appointments) {
      const hasSession =
        appointment.status === "Realizado" &&
        sessions.some(
          (session) =>
            session.date.toISOString().slice(0, 10) === appointment.date &&
            session.time === appointment.time,
        );

      if (!hasSession) {
        const isCompleted = appointment.status === "Realizado";
        const type =
          appointment.status === "Agendado"
            ? "upcoming"
            : isCompleted
              ? "session"
              : appointment.status.toLowerCase();
        clinicalEvents.push({
          id: `appointment-${appointment.id}`,
          type,
          date: appointment.date,
          time: appointment.time,
          title:
            appointment.status === "Agendado"
              ? "Próxima sessão"
              : isCompleted
                ? "Atendimento realizado"
                : appointment.status === "Falta"
                  ? "Falta registrada"
                  : "Sessão cancelada",
          modality: appointment.modality,
          summary: appointment.notes,
        });
      }
    }

    if (record?.evolution) {
      clinicalEvents.push({
        id: `evolution-${record.id}`,
        type: "evolution",
        date: record.updatedAt.toISOString().slice(0, 10),
        title: "Evolução das queixas",
        summary: record.evolution,
        chiefComplaint: record.chiefComplaint,
        nextSteps: record.treatmentPlan,
      });
    }

    for (const [index, milestone] of (record?.milestones || []).entries()) {
      clinicalEvents.push({
        id: `milestone-${index}-${milestone.date}`,
        type: "milestone",
        date: milestone.date,
        title: milestone.title,
        summary: milestone.description,
      });
    }

    clinicalEvents.sort((first, second) => {
      const firstValue = `${first.date}T${first.time || "12:00"}`;
      const secondValue = `${second.date}T${second.time || "12:00"}`;
      return secondValue.localeCompare(firstValue);
    });

    response.json({
      chiefComplaint: record?.chiefComplaint || "",
      treatmentPlan: record?.treatmentPlan || "",
      therapeuticGoals: record?.therapeuticGoals || [],
      milestones: record?.milestones || [],
      events: clinicalEvents,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/sessions", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const sessions = await Session.find({
      ownerId: userId,
      patientId: request.params.patientId,
    }).sort({ date: -1, time: -1 });

    response.json(sessions.map(serializeSession));
  } catch (error) {
    next(error);
  }
});

router.post("/sessions", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const input = sessionInput(request.body, request.ownedPatient.modality);

    if (!input) {
      return response
        .status(400)
        .json({ error: "Informe uma data e um horário válidos para a sessão." });
    }

    const session = await Session.create({
      ownerId: userId,
      patientId: request.params.patientId,
      ...input,
    });

    return response.status(201).json(serializeSession(session));
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({ error: "Dados da sessão inválidos." });
    }

    return next(error);
  }
});

router.patch("/sessions/:sessionId", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.sessionId)) {
      return response.status(404).json({ error: "Sessão não encontrada." });
    }

    const { userId } = getAuth(request);
    const existing = await Session.findOne({
      _id: request.params.sessionId,
      ownerId: userId,
      patientId: request.params.patientId,
    });

    if (!existing) {
      return response.status(404).json({ error: "Sessão não encontrada." });
    }

    const input = sessionInput(request.body, existing.type);

    if (!input) {
      return response
        .status(400)
        .json({ error: "Informe uma data e um horário válidos para a sessão." });
    }

    const session = await Session.findOneAndUpdate(
      {
        _id: request.params.sessionId,
        ownerId: userId,
        patientId: request.params.patientId,
      },
      input,
      { new: true, runValidators: true },
    );

    if (!session) {
      return response.status(404).json({ error: "Sessão não encontrada." });
    }

    return response.json(serializeSession(session));
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({ error: "Dados da sessão inválidos." });
    }

    return next(error);
  }
});

export default router;
