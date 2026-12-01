import { Router } from "express";
import { getAuth } from "@clerk/express";
import { requireApiAuth } from "../middleware/requireApiAuth.js";
import {
  acceptLegalTerms,
  getAccountState,
} from "../services/accountService.js";
import { Appointment } from "../models/Appointment.js";
import { Patient } from "../models/Patient.js";
import { Session } from "../models/Session.js";
import { FinancialEntry } from "../models/FinancialEntry.js";
import { PatientPackage } from "../models/PatientPackage.js";
import { createAccountExport } from "../services/dataExportService.js";

const router = Router();

const brazilDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});
const brazilCurrencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function dateInBrazil() {
  const parts = brazilDateFormatter.formatToParts(new Date());
  const year = parts.find((part) => part.type === "year").value;
  const month = parts.find((part) => part.type === "month").value;
  const day = parts.find((part) => part.type === "day").value;
  return `${year}-${month}-${day}`;
}

function addDays(dateValue, days) {
  const date = new Date(`${dateValue}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatDate(dateValue) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateValue))) {
    return String(dateValue || "");
  }

  const [year, month, day] = dateValue.split("-");
  return `${day}/${month}/${year}`;
}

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

router.get(
  "/account/export",
  requireApiAuth,
  async (request, response, next) => {
    try {
      const { userId } = getAuth(request);
      const exportedData = await createAccountExport(userId);
      const exportDate = new Date().toISOString().slice(0, 10);
      response.set({
        "Cache-Control": "no-store, max-age=0",
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="psymple-exportacao-${exportDate}.json"`,
      });
      response.status(200).send(JSON.stringify(exportedData, null, 2));
    } catch (error) {
      next(error);
    }
  },
);

router.post("/account/accept-legal", requireApiAuth, async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    await acceptLegalTerms(userId, {
      acceptedTerms: request.body.acceptedTerms === true,
      acceptedPrivacy: request.body.acceptedPrivacy === true,
      marketingConsent: request.body.marketingConsent === true,
      source: "trial-start",
    });
    response.json(await getAccountState(userId));
  } catch (error) {
    if (error instanceof Error && /documentos obrigatórios/.test(error.message)) {
      return response.status(400).json({ error: error.message });
    }
    next(error);
  }
});

router.get("/dashboard/alerts", requireApiAuth, async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const today = dateInBrazil();
    const futureDate = addDays(today, 7);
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
          message: `${name} confirmou o atendimento de ${formatDate(appointment.date)} às ${appointment.time}.`,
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
          message: `${name} ainda não confirmou o atendimento de ${formatDate(appointment.date)} às ${appointment.time}.`,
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
          message: `${name} solicitou o reagendamento do atendimento de ${formatDate(appointment.date)} às ${appointment.time}.`,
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
          message: `O atendimento de ${name} realizado em ${formatDate(appointment.date)} está sem registro clínico vinculado.`,
          path: `/pacientes/${appointment.patientId}?aba=prontuario`,
        });
      }
    }

    for (const entry of entries) {
      alerts.push({
        id: `payment-${entry.id}`,
        type: "warning",
        title: "Pagamento pendente",
        message: `${patientNames.get(entry.patientId.toString()) || "Paciente"} · ${brazilCurrencyFormatter.format(entry.amount)}, com vencimento em ${formatDate(entry.dueDate)}.`,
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
          message: `O pacote ${item.name} de ${patientNames.get(item.patientId.toString()) || "paciente"} tem ${remaining} ${remaining === 1 ? "sessão restante" : "sessões restantes"}.`,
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
