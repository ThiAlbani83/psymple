import { Router } from "express";
import { getAuth } from "@clerk/express";
import mongoose from "mongoose";
import { Patient } from "../models/Patient.js";
import { requireApiAuth } from "../middleware/requireApiAuth.js";
import clinicalRecordsRoutes from "./patientClinicalRecords.js";
import { Appointment } from "../models/Appointment.js";
import { requireEntitlement } from "../middleware/requireEntitlement.js";

const router = Router();

function calculateAge(birthDate) {
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const hasNotHadBirthday =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() &&
      today.getDate() < birth.getDate());

  return hasNotHadBirthday ? age - 1 : age;
}

function initialsFromName(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function onlyDigits(value) {
  return String(value || "").replace(/\D/g, "");
}

function formatAppointment(appointment) {
  const [year, month, day] = appointment.date.split("-").map(Number);
  const date = new Date(year, month - 1, day).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return `${date} às ${appointment.time}`;
}

function serializePatient(
  patient,
  upcomingAppointment,
  latestAppointment,
  includePrivate = false,
) {
  const data = patient.toJSON();

  return {
    ...data,
    ...(includePrivate
      ? {
          cpf: patient.cpf,
          legalGuardian: patient.legalGuardian
            ? {
                ...data.legalGuardian,
                cpf: patient.legalGuardian.cpf,
              }
            : undefined,
        }
      : {}),
    birthDate: patient.birthDate.toISOString().slice(0, 10),
    age: calculateAge(patient.birthDate),
    lastSession: latestAppointment
      ? formatAppointment(latestAppointment)
      : "Não registrada",
    nextSession: upcomingAppointment
      ? formatAppointment(upcomingAppointment)
      : "Não agendada",
  };
}

function patientInput(body) {
  const input = {
    name: String(body.name || "").trim(),
    cpf: onlyDigits(body.cpf),
    birthDate: body.birthDate,
    isMinor: Boolean(body.isMinor),
    phone: String(body.phone || "").trim(),
    email: String(body.email || "").trim().toLowerCase(),
    modality: body.modality,
    status: body.status,
    notes: String(body.notes || "").trim(),
    whatsappConsent:
      body.whatsappConsent === true || body.whatsappConsent === "on",
    whatsappConsentAt:
      body.whatsappConsent === true || body.whatsappConsent === "on"
        ? new Date()
        : null,
  };

  if (input.isMinor) {
    input.legalGuardian = {
      name: String(body.guardianName || "").trim(),
      relation: String(body.guardianRelation || "").trim(),
      cpf: onlyDigits(body.guardianCpf),
      phone: String(body.guardianPhone || "").trim(),
      email: String(body.guardianEmail || "").trim().toLowerCase(),
    };
  }

  return input;
}

router.use(requireApiAuth);
router.use(requireEntitlement);
router.use("/:patientId", clinicalRecordsRoutes);

router.get("/", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const patients = await Patient.find({ ownerId: userId }).sort({
      name: 1,
    });
    const patientIds = patients.map((patient) => patient._id);
    const appointments = await Appointment.find({
      ownerId: userId,
      patientId: { $in: patientIds },
    }).sort({ date: 1, time: 1 });
    const now = new Date();

    response.json(
      patients.map((patient) => {
        const patientAppointments = appointments.filter(
          (appointment) =>
            appointment.patientId?.toString() === patient._id.toString(),
        );
        const upcoming = patientAppointments.find(
          (appointment) =>
            appointment.status === "Agendado" &&
            new Date(`${appointment.date}T${appointment.time}:00`) >= now,
        );
        const latest = patientAppointments
          .filter(
            (appointment) =>
              appointment.status === "Realizado" ||
              appointment.status === "Falta",
          )
          .at(-1);

        return serializePatient(patient, upcoming, latest);
      }),
    );
  } catch (error) {
    next(error);
  }
});

router.post("/", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const input = patientInput(request.body);

    if (
      !input.name ||
      input.cpf.length !== 11 ||
      !input.birthDate ||
      !input.phone ||
      !input.email
    ) {
      return response
        .status(400)
        .json({ error: "Preencha todos os dados obrigatórios do paciente." });
    }

    if (
      input.isMinor &&
      (!input.legalGuardian.name ||
        !input.legalGuardian.relation ||
        input.legalGuardian.cpf.length !== 11 ||
        !input.legalGuardian.phone ||
        !input.legalGuardian.email)
    ) {
      return response
        .status(400)
        .json({ error: "Preencha todos os dados do responsável legal." });
    }

    const patient = await Patient.create({
      ownerId: userId,
      initials: initialsFromName(input.name),
      ...input,
    });

    return response.status(201).json(serializePatient(patient, null, null, true));
  } catch (error) {
    if (error?.code === 11000) {
      return response
        .status(409)
        .json({ error: "Já existe um paciente cadastrado com este CPF." });
    }

    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({ error: "Dados do paciente inválidos." });
    }

    return next(error);
  }
});

router.patch("/:patientId", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.patientId)) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }

    const { userId } = getAuth(request);
    const input = patientInput(request.body);

    if (
      !input.name ||
      input.cpf.length !== 11 ||
      !input.birthDate ||
      !input.phone ||
      !input.email
    ) {
      return response
        .status(400)
        .json({ error: "Preencha todos os dados obrigatórios do paciente." });
    }

    if (
      input.isMinor &&
      (!input.legalGuardian.name ||
        !input.legalGuardian.relation ||
        input.legalGuardian.cpf.length !== 11 ||
        !input.legalGuardian.phone ||
        !input.legalGuardian.email)
    ) {
      return response
        .status(400)
        .json({ error: "Preencha todos os dados do responsável legal." });
    }

    const patient = await Patient.findOneAndUpdate(
      { _id: request.params.patientId, ownerId: userId },
      {
        ...input,
        initials: initialsFromName(input.name),
        legalGuardian: input.isMinor ? input.legalGuardian : undefined,
      },
      { new: true, runValidators: true },
    );

    if (!patient) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }

    return response.json(
      serializePatient(patient, null, null, true),
    );
  } catch (error) {
    if (error?.code === 11000) {
      return response
        .status(409)
        .json({ error: "Já existe um paciente cadastrado com este CPF." });
    }

    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({ error: "Dados do paciente inválidos." });
    }

    return next(error);
  }
});

router.patch("/:patientId/archive", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.patientId)) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }
    const { userId } = getAuth(request);
    const patient = await Patient.findOne({
      _id: request.params.patientId,
      ownerId: userId,
    });
    if (!patient) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }

    patient.status = request.body.archived ? "Inativo" : "Ativo";
    await patient.save();
    return response.json(serializePatient(patient, null, null, true));
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({ error: "Não foi possível alterar o paciente." });
    }
    return next(error);
  }
});

router.get("/:patientId", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.patientId)) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }

    const { userId } = getAuth(request);
    const patient = await Patient.findOne({
      _id: request.params.patientId,
      ownerId: userId,
    });

    if (!patient) {
      return response.status(404).json({ error: "Paciente não encontrado." });
    }

    const appointments = await Appointment.find({
      ownerId: userId,
      patientId: patient._id,
    }).sort({ date: 1, time: 1 });
    const now = new Date();
    const upcoming = appointments.find(
      (appointment) =>
        appointment.status === "Agendado" &&
        new Date(`${appointment.date}T${appointment.time}:00`) >= now,
    );
    const latest = appointments
      .filter(
        (appointment) =>
          appointment.status === "Realizado" ||
          appointment.status === "Falta",
      )
      .at(-1);

    return response.json(serializePatient(patient, upcoming, latest, true));
  } catch (error) {
    return next(error);
  }
});

export default router;
