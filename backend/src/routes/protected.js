import { Router } from "express";
import { getAuth } from "@clerk/express";
import { requireApiAuth } from "../middleware/requireApiAuth.js";
import { getAccountState } from "../services/accountService.js";
import { Appointment } from "../models/Appointment.js";
import { Patient } from "../models/Patient.js";
import { Session } from "../models/Session.js";
import { FinancialEntry } from "../models/FinancialEntry.js";
import { PatientPackage } from "../models/PatientPackage.js";

const router = Router();

router.get("/me", requireApiAuth, (request, response) => {
  const { userId } = getAuth(request);
  response.json({ userId });
});

router.get("/account", requireApiAuth, async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    response.json(await getAccountState(userId));
  } catch (error) {
    next(error);
  }
});

router.get("/dashboard/alerts", requireApiAuth, async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const today = new Date().toISOString().slice(0, 10);
    const future = new Date();
    future.setDate(future.getDate() + 7);
    const futureDate = future.toISOString().slice(0, 10);
    const [appointments, patients, sessions, entries, packages] =
      await Promise.all([
        Appointment.find({
          ownerId: userId,
          status: { $in: ["Agendado", "Realizado"] },
          date: { $lte: futureDate },
        }),
        Patient.find({ ownerId: userId }),
        Session.find({ ownerId: userId }).select("appointmentId date"),
        FinancialEntry.find({ ownerId: userId, status: "pending" }),
        PatientPackage.find({ ownerId: userId, status: "active" }),
      ]);
    const patientNames = new Map(
      patients.map((patient) => [patient.id, patient.name]),
    );
    const sessionAppointmentIds = new Set(
      sessions
        .map((session) => session.appointmentId?.toString())
        .filter(Boolean),
    );
    const alerts = [];

    for (const appointment of appointments) {
      const name = patientNames.get(appointment.patientId?.toString()) || "Paciente";
      if (
        appointment.status === "Agendado" &&
        appointment.confirmationStatus === "confirmed"
      ) {
        alerts.push({
          id: `confirmed-${appointment.id}`,
          type: "success",
          title: "Consulta confirmada",
          message: `${name} confirmou a sessão de ${appointment.date} às ${appointment.time}.`,
          path: "/calendario",
        });
      }
      if (
        appointment.status === "Agendado" &&
        appointment.date >= today &&
        appointment.confirmationStatus === "pending"
      ) {
        alerts.push({
          id: `pending-${appointment.id}`,
          type: "warning",
          title: "Aguardando confirmação",
          message: `${name} ainda não confirmou ${appointment.date} às ${appointment.time}.`,
          path: "/calendario",
        });
      }
      if (
        appointment.status === "Agendado" &&
        appointment.confirmationStatus === "reschedule_requested"
      ) {
        alerts.push({
          id: `reschedule-${appointment.id}`,
          type: "warning",
          title: "Reagendamento solicitado",
          message: `${name} pediu para reagendar a sessão de ${appointment.date}.`,
          path: "/calendario",
        });
      }
      if (
        appointment.status === "Realizado" &&
        !sessionAppointmentIds.has(appointment.id)
      ) {
        alerts.push({
          id: `record-${appointment.id}`,
          type: "info",
          title: "Registro clínico pendente",
          message: `A sessão de ${name} em ${appointment.date} está sem registro vinculado.`,
          path: `/pacientes/${appointment.patientId}`,
        });
      }
    }

    for (const entry of entries) {
      alerts.push({
        id: `payment-${entry.id}`,
        type: "warning",
        title: "Pagamento pendente",
        message: `${patientNames.get(entry.patientId.toString()) || "Paciente"} · R$ ${entry.amount.toFixed(2)}`,
        path: "/financeiro",
      });
    }
    for (const item of packages) {
      const remaining = item.sessionsTotal - item.sessionsUsed;
      if (remaining <= 2) {
        alerts.push({
          id: `package-${item.id}`,
          type: "info",
          title: "Pacote próximo do fim",
          message: `${item.name} de ${patientNames.get(item.patientId.toString()) || "paciente"} possui ${remaining} sessão${remaining === 1 ? "" : "ões"} restante${remaining === 1 ? "" : "s"}.`,
          path: "/financeiro",
        });
      }
    }

    response.json(alerts.slice(0, 30));
  } catch (error) {
    next(error);
  }
});

export default router;
