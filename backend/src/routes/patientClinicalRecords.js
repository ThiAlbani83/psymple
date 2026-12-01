import { Router } from "express";
import { randomUUID } from "node:crypto";
import { getAuth } from "@clerk/express";
import mongoose from "mongoose";
import { requireApiAuth } from "../middleware/requireApiAuth.js";
import { MedicalRecord } from "../models/MedicalRecord.js";
import { Patient } from "../models/Patient.js";
import { Session } from "../models/Session.js";
import { Appointment } from "../models/Appointment.js";
import {
  buildEvolutionDraft,
  buildPreSessionSummary,
} from "../services/clinicalAssistantService.js";
import { Anamnesis } from "../models/Anamnesis.js";
import { AnamnesisTemplate } from "../models/AnamnesisTemplate.js";
import { PatientAttachment } from "../models/PatientAttachment.js";
import { ClinicalDocument } from "../models/ClinicalDocument.js";
import { Account } from "../models/Account.js";
import { PatientContract } from "../models/PatientContract.js";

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
    customFields: Array.isArray(body.customFields)
      ? body.customFields.map((field) => ({
          key: String(field?.key || "").trim(),
          label: String(field?.label || "").trim(),
          value: String(field?.value || "").trim(),
        }))
      : [],
    templateFieldKeys: Array.isArray(body.templateFieldKeys)
      ? body.templateFieldKeys.map((key) => String(key))
      : [],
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
      id: String(goal?.id || randomUUID()),
      description: String(goal?.description || "").trim(),
      indicator: String(goal?.indicator || "").trim(),
      baseline:
        goal?.baseline === "" || goal?.baseline == null
          ? null
          : Number(goal.baseline),
      targetValue:
        goal?.targetValue === "" || goal?.targetValue == null
          ? null
          : Number(goal.targetValue),
      unit: String(goal?.unit || "/10").trim() || "/10",
      reviewEveryDays: Number(goal?.reviewEveryDays || 30),
      status: String(goal?.status || "Não iniciado"),
      targetDate: String(goal?.targetDate || ""),
      reviews: Array.isArray(goal?.reviews)
        ? goal.reviews.map((review) => ({
            date: String(review?.date || ""),
            value: Number(review?.value),
            note: String(review?.note || "").trim(),
            sessionId: String(review?.sessionId || ""),
          }))
        : [],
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

    for (const goal of record?.therapeuticGoals || []) {
      for (const [reviewIndex, review] of (goal.reviews || []).entries()) {
        clinicalEvents.push({
          id: `goal-review-${goal.id}-${reviewIndex}`,
          type: "goal-review",
          date: review.date,
          title: goal.description,
          summary: review.note,
          goalIndicator: goal.indicator,
          goalValue: review.value,
          goalUnit: goal.unit,
        });
      }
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

router.get("/attachments", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const attachments = await PatientAttachment.find({
      ownerId: userId,
      patientId: request.params.patientId,
    }).sort({ createdAt: -1 });
    response.json(attachments);
  } catch (error) {
    next(error);
  }
});

router.post("/attachments", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const name = String(request.body.name || "").trim();
    const category = String(request.body.category || "Outro");
    const mimeType = String(request.body.mimeType || "");
    const size = Number(request.body.size || 0);
    const data = String(request.body.data || "");
    const dataMatch = data.match(
      /^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/,
    );
    const decodedSize = dataMatch
      ? Buffer.from(dataMatch[2], "base64").byteLength
      : 0;
    const allowedMimeTypes = new Set([
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ]);

    if (
      !name ||
      !allowedMimeTypes.has(mimeType) ||
      !Number.isInteger(size) ||
      size <= 0 ||
      size > 2 * 1024 * 1024 ||
      !dataMatch ||
      dataMatch[1] !== mimeType ||
      decodedSize !== size
    ) {
      return response.status(400).json({
        error:
          "Envie um PDF, imagem, documento do Word ou TXT de até 2 MB.",
      });
    }

    const attachment = await PatientAttachment.create({
      ownerId: userId,
      patientId: request.params.patientId,
      name,
      category,
      mimeType,
      size,
      data,
      notes: String(request.body.notes || "").trim(),
    });
    response.status(201).json(attachment);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response
        .status(400)
        .json({ error: "Dados do anexo inválidos." });
    }
    next(error);
  }
});

router.get("/attachments/:attachmentId", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.attachmentId)) {
      return response.status(404).json({ error: "Anexo não encontrado." });
    }
    const { userId } = getAuth(request);
    const attachment = await PatientAttachment.findOne({
      _id: request.params.attachmentId,
      ownerId: userId,
      patientId: request.params.patientId,
    }).select("+data");
    if (!attachment) {
      return response.status(404).json({ error: "Anexo não encontrado." });
    }
    response.json(attachment);
  } catch (error) {
    next(error);
  }
});

router.delete("/attachments/:attachmentId", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.attachmentId)) {
      return response.status(404).json({ error: "Anexo não encontrado." });
    }
    const { userId } = getAuth(request);
    const deleted = await PatientAttachment.findOneAndDelete({
      _id: request.params.attachmentId,
      ownerId: userId,
      patientId: request.params.patientId,
    });
    if (!deleted) {
      return response.status(404).json({ error: "Anexo não encontrado." });
    }
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.get("/documents", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const documents = await ClinicalDocument.find({
      ownerId: userId,
      patientId: request.params.patientId,
    }).sort({ issuedAt: -1 });
    response.json(documents);
  } catch (error) {
    next(error);
  }
});

router.get("/contracts", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const contracts = await PatientContract.find({
      ownerId: userId,
      patientId: request.params.patientId,
    }).sort({ createdAt: -1 });
    response.json(contracts);
  } catch (error) {
    next(error);
  }
});

router.post("/contracts", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const account = await Account.findOne({ ownerId: userId });
    const title = String(request.body.title || "").trim();
    const content = String(request.body.content || "").trim();
    const signatureMethod = String(
      request.body.signatureMethod || "electronic",
    );
    if (
      !title ||
      !content ||
      !["electronic", "presential"].includes(signatureMethod)
    ) {
      return response.status(400).json({
        error: "Preencha o título e o conteúdo do contrato.",
      });
    }
    if (!account?.professionalName || !account?.professionalRegistration) {
      return response.status(409).json({
        error:
          "Cadastre o nome profissional e o CRP na identificação do profissional antes de gerar contratos.",
      });
    }

    const previous = await PatientContract.findOne({
      ownerId: userId,
      patientId: request.params.patientId,
    }).sort({ version: -1 });
    const contract = await PatientContract.create({
      ownerId: userId,
      patientId: request.params.patientId,
      title,
      content,
      version: (previous?.version || 0) + 1,
      signatureMethod,
      status:
        signatureMethod === "presential"
          ? "awaiting_signed_document"
          : "pending_signatures",
      professionalName: account?.professionalName || "",
      professionalRegistration: account?.professionalRegistration || "",
      patientName: request.ownedPatient.name,
      guardianName: request.ownedPatient.legalGuardian?.name || "",
      issuedAt: request.body.issuedAt || new Date(),
    });
    response.status(201).json(contract);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response
        .status(400)
        .json({ error: "Dados do contrato inválidos." });
    }
    next(error);
  }
});

router.patch("/contracts/:contractId", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.contractId)) {
      return response.status(404).json({ error: "Contrato não encontrado." });
    }
    const { userId } = getAuth(request);
    const contract = await PatientContract.findOne({
      _id: request.params.contractId,
      ownerId: userId,
      patientId: request.params.patientId,
    });
    if (!contract) {
      return response.status(404).json({ error: "Contrato não encontrado." });
    }
    if (contract.status === "signed") {
      return response.status(409).json({
        error: "Crie uma nova versão para corrigir um contrato assinado.",
      });
    }

    const title = String(request.body.title || "").trim();
    const content = String(request.body.content || "").trim();
    const signatureMethod = String(
      request.body.signatureMethod || contract.signatureMethod,
    );
    if (
      !title ||
      !content ||
      !["electronic", "presential"].includes(signatureMethod)
    ) {
      return response.status(400).json({
        error: "Revise o título, o conteúdo e o tipo de assinatura.",
      });
    }
    contract.title = title;
    contract.content = content;
    contract.signatureMethod = signatureMethod;
    contract.issuedAt = request.body.issuedAt || contract.issuedAt;
    contract.signatures = [];
    contract.status =
      signatureMethod === "presential"
        ? "awaiting_signed_document"
        : "pending_signatures";
    contract.signedFileName = "";
    contract.signedFileMimeType = "";
    contract.signedFileSize = 0;
    contract.signedFileData = "";
    contract.signedFileUploadedAt = null;
    await contract.save();
    response.json(contract);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response
        .status(400)
        .json({ error: "Dados do contrato inválidos." });
    }
    next(error);
  }
});

router.post("/contracts/:contractId/signatures", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.contractId)) {
      return response.status(404).json({ error: "Contrato não encontrado." });
    }
    const { userId } = getAuth(request);
    const contract = await PatientContract.findOne({
      _id: request.params.contractId,
      ownerId: userId,
      patientId: request.params.patientId,
    });
    if (!contract) {
      return response.status(404).json({ error: "Contrato não encontrado." });
    }
    if (contract.status === "signed") {
      return response.status(409).json({
        error: "Este contrato já está assinado pelas partes.",
      });
    }
    if (contract.signatureMethod !== "electronic") {
      return response.status(409).json({
        error:
          "Contratos presenciais são concluídos pelo upload do documento assinado.",
      });
    }

    const role = String(request.body.role || "");
    const fullName = String(request.body.fullName || "").trim();
    const acknowledged = request.body.acknowledged === true;
    const expectedRoles = contract.guardianName
      ? ["professional", "guardian"]
      : ["professional", "patient"];
    if (
      !expectedRoles.includes(role) ||
      !fullName ||
      !acknowledged ||
      contract.signatures.some((signature) => signature.role === role)
    ) {
      return response.status(400).json({
        error: "Revise a parte, o nome e a confirmação da assinatura.",
      });
    }

    contract.signatures.push({
      role,
      fullName,
      signedAt:
        contract.signatureMethod === "presential" && request.body.signedAt
          ? new Date(`${request.body.signedAt}T12:00:00`)
          : new Date(),
      method: contract.signatureMethod,
      acknowledgment:
        contract.signatureMethod === "electronic"
          ? "Declara ter lido o contrato e concordado eletronicamente com esta versão."
          : "Assinatura presencial confirmada pelo profissional responsável.",
    });

    const allSigned = expectedRoles.every((expectedRole) =>
      contract.signatures.some((signature) => signature.role === expectedRole),
    );
    if (allSigned) {
      const signatureText = contract.signatures
        .map((signature) => {
          const roleLabel =
            signature.role === "professional"
              ? "Profissional"
              : signature.role === "guardian"
                ? "Responsável legal"
                : "Paciente";
          return `${roleLabel}: ${signature.fullName}\nRegistrado em: ${signature.signedAt.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`;
        })
        .join("\n\n");
      contract.signedFileName = `${contract.title} — versão ${contract.version}.txt`;
      contract.signedFileMimeType = "text/plain";
      contract.signedFileSize = Buffer.byteLength(
        `${contract.content}\n\nASSINATURAS\n\n${signatureText}`,
      );
      contract.signedFileUploadedAt = new Date();
      contract.signedFileData = `data:text/plain;base64,${Buffer.from(
        `${contract.content}\n\nASSINATURAS\n\n${signatureText}`,
      ).toString("base64")}`;
      contract.status = "signed";
    }
    await contract.save();
    response.json(contract);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response
        .status(400)
        .json({ error: "Dados da assinatura inválidos." });
    }
    next(error);
  }
});

router.post(
  "/contracts/:contractId/signed-document",
  async (request, response, next) => {
    try {
      if (!mongoose.isValidObjectId(request.params.contractId)) {
        return response.status(404).json({ error: "Contrato não encontrado." });
      }
      const { userId } = getAuth(request);
      const contract = await PatientContract.findOne({
        _id: request.params.contractId,
        ownerId: userId,
        patientId: request.params.patientId,
      });
      if (!contract) {
        return response.status(404).json({ error: "Contrato não encontrado." });
      }
      if (contract.signatureMethod !== "presential") {
        return response.status(409).json({
          error: "O upload de documento é destinado a contratos presenciais.",
        });
      }
      if (contract.status === "signed") {
        return response.status(409).json({
          error: "Este contrato já possui um documento assinado.",
        });
      }

      const name = String(request.body.name || "").trim();
      const mimeType = String(request.body.mimeType || "");
      const size = Number(request.body.size || 0);
      const data = String(request.body.data || "");
      const dataMatch = data.match(
        /^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/,
      );
      const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);
      const decodedSize = dataMatch
        ? Buffer.from(dataMatch[2], "base64").byteLength
        : 0;
      if (
        !name ||
        !allowedTypes.has(mimeType) ||
        !Number.isInteger(size) ||
        size <= 0 ||
        size > 2 * 1024 * 1024 ||
        !dataMatch ||
        dataMatch[1] !== mimeType ||
        decodedSize !== size
      ) {
        return response.status(400).json({
          error: "Envie o contrato assinado em PDF, JPG ou PNG de até 2 MB.",
        });
      }

      contract.signedFileName = name;
      contract.signedFileMimeType = mimeType;
      contract.signedFileSize = size;
      contract.signedFileData = data;
      contract.signedFileUploadedAt = new Date();
      contract.status = "signed";
      await contract.save();
      response.json(contract);
    } catch (error) {
      if (error instanceof mongoose.Error.ValidationError) {
        return response
          .status(400)
          .json({ error: "Arquivo do contrato inválido." });
      }
      next(error);
    }
  },
);

router.get(
  "/contracts/:contractId/signed-document",
  async (request, response, next) => {
    try {
      if (!mongoose.isValidObjectId(request.params.contractId)) {
        return response.status(404).json({ error: "Contrato não encontrado." });
      }
      const { userId } = getAuth(request);
      const contract = await PatientContract.findOne({
        _id: request.params.contractId,
        ownerId: userId,
        patientId: request.params.patientId,
      }).select("+signedFileData");
      if (!contract?.signedFileData) {
        return response
          .status(404)
          .json({ error: "Documento assinado não encontrado." });
      }
      response.json({
        id: contract.id,
        name: contract.signedFileName,
        mimeType: contract.signedFileMimeType,
        data: contract.signedFileData,
      });
    } catch (error) {
      next(error);
    }
  },
);

router.delete("/contracts/:contractId", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.contractId)) {
      return response.status(404).json({ error: "Contrato não encontrado." });
    }
    const { userId } = getAuth(request);
    const contract = await PatientContract.findOne({
      _id: request.params.contractId,
      ownerId: userId,
      patientId: request.params.patientId,
    });
    if (!contract) {
      return response.status(404).json({ error: "Contrato não encontrado." });
    }
    if (contract.status === "signed") {
      return response.status(409).json({
        error: "Contratos assinados não podem ser excluídos.",
      });
    }
    await contract.deleteOne();
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.post("/documents", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const account = await Account.findOne({ ownerId: userId });
    const title = String(request.body.title || "").trim();
    const content = String(request.body.content || "").trim();
    const type = String(request.body.type || "");
    const allowedTypes = [
      "Laudo psicológico",
      "Atestado",
      "Declaração",
      "Encaminhamento",
    ];
    if (!title || !content || !allowedTypes.includes(type)) {
      return response.status(400).json({
        error: "Preencha o tipo, o título e o conteúdo do documento.",
      });
    }

    const document = await ClinicalDocument.create({
      ownerId: userId,
      patientId: request.params.patientId,
      type,
      title,
      content,
      issuedAt: request.body.issuedAt || new Date(),
      professionalName: account?.professionalName || "",
      professionalRegistration: account?.professionalRegistration || "",
      professionalDocument: account?.professionalDocument || "",
      professionalAddress: account?.professionalAddress || "",
    });
    response.status(201).json(document);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response
        .status(400)
        .json({ error: "Dados do documento inválidos." });
    }
    next(error);
  }
});

router.delete("/documents/:documentId", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.documentId)) {
      return response.status(404).json({ error: "Documento não encontrado." });
    }
    const { userId } = getAuth(request);
    const deleted = await ClinicalDocument.findOneAndDelete({
      _id: request.params.documentId,
      ownerId: userId,
      patientId: request.params.patientId,
    });
    if (!deleted) {
      return response.status(404).json({ error: "Documento não encontrado." });
    }
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.get("/anamnesis", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    response.json(
      await Anamnesis.find({
        ownerId: userId,
        patientId: request.params.patientId,
      }).sort({ updatedAt: -1 }),
    );
  } catch (error) {
    next(error);
  }
});

router.post("/anamnesis", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const template = await AnamnesisTemplate.findOne({
      _id: request.body.templateId,
      ownerId: userId,
    });
    if (!template) {
      return response.status(404).json({ error: "Modelo de anamnese não encontrado." });
    }
    const answers = new Map(
      Array.isArray(request.body.sections)
        ? request.body.sections.map((section) => [
            `${section.title}:${section.prompt}`,
            String(section.answer || "").trim(),
          ])
        : [],
    );
    const anamnesis = await Anamnesis.create({
      ownerId: userId,
      patientId: request.params.patientId,
      templateId: template._id,
      templateName: template.name,
      sections: template.sections.map((section) => ({
        title: section.title,
        prompt: section.prompt,
        answer: answers.get(`${section.title}:${section.prompt}`) || "",
      })),
    });
    response.status(201).json(anamnesis);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({ error: "Dados da anamnese inválidos." });
    }
    next(error);
  }
});

router.patch("/anamnesis/:anamnesisId", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const anamnesis = await Anamnesis.findOneAndUpdate(
      {
        _id: request.params.anamnesisId,
        ownerId: userId,
        patientId: request.params.patientId,
      },
      {
        sections: Array.isArray(request.body.sections)
          ? request.body.sections.map((section) => ({
              title: String(section.title || "").trim(),
              prompt: String(section.prompt || "").trim(),
              answer: String(section.answer || "").trim(),
            }))
          : [],
      },
      { new: true, runValidators: true },
    );
    if (!anamnesis) {
      return response.status(404).json({ error: "Anamnese não encontrada." });
    }
    response.json(anamnesis);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({ error: "Dados da anamnese inválidos." });
    }
    next(error);
  }
});

router.get("/clinical-assistant/summary", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const summary = await buildPreSessionSummary(
      userId,
      request.params.patientId,
    );
    response.json(summary);
  } catch (error) {
    next(error);
  }
});

router.post("/clinical-assistant/evolution-draft", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const draft = await buildEvolutionDraft(userId, request.params.patientId);
    if (!draft) {
      return response.status(404).json({
        error: "Registre uma sessão antes de gerar o rascunho de evolução.",
      });
    }
    response.json(draft);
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
