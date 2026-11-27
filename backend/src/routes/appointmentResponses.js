import { Router } from "express";
import { Appointment } from "../models/Appointment.js";
import { Patient } from "../models/Patient.js";
import { Communication } from "../models/Communication.js";

const router = Router();

router.get("/:token", async (request, response, next) => {
  try {
    const appointment = await Appointment.findOne({
      confirmationToken: request.params.token,
      status: "Agendado",
    }).select("+confirmationToken");

    if (!appointment) {
      return response.status(404).json({
        error: "Este link de confirmação é inválido ou já expirou.",
      });
    }

    const patient = await Patient.findOne({
      _id: appointment.patientId,
      ownerId: appointment.ownerId,
    });
    if (!patient) {
      return response.status(404).json({ error: "Agendamento não encontrado." });
    }

    return response.json({
      patientFirstName: patient.name.split(/\s+/)[0],
      date: appointment.date,
      time: appointment.time,
      modality: appointment.modality,
      confirmationStatus: appointment.confirmationStatus,
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/:token", async (request, response, next) => {
  try {
    const action = String(request.body.action || "");
    if (!["confirm", "reschedule"].includes(action)) {
      return response.status(400).json({ error: "Ação inválida." });
    }

    const appointment = await Appointment.findOne({
      confirmationToken: request.params.token,
      status: "Agendado",
    }).select("+confirmationToken");
    if (!appointment) {
      return response.status(404).json({
        error: "Este link de confirmação é inválido ou já expirou.",
      });
    }

    appointment.confirmationStatus =
      action === "confirm" ? "confirmed" : "reschedule_requested";
    appointment.confirmationAt = new Date();
    appointment.confirmationNote = String(request.body.note || "").trim().slice(0, 500);
    if (action === "reschedule") {
      appointment.unconfirmedAlertAt = appointment.unconfirmedAlertAt || new Date();
    }
    await appointment.save();

    await Communication.create({
      ownerId: appointment.ownerId,
      patientId: appointment.patientId,
      appointmentId: appointment._id,
      notificationKey: `response:${appointment.id}:${action}`,
      kind: "manual",
      channel: "system",
      status: "sent",
      message:
        action === "confirm"
          ? "Paciente confirmou o agendamento."
          : `Paciente solicitou reagendamento.${
              appointment.confirmationNote
                ? ` Observação: ${appointment.confirmationNote}`
                : ""
            }`,
    }).catch((error) => {
      if (error?.code !== 11000) throw error;
    });

    return response.json({
      confirmationStatus: appointment.confirmationStatus,
      message:
        action === "confirm"
          ? "Agendamento confirmado com sucesso."
          : "Solicitação de reagendamento enviada ao profissional.",
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
