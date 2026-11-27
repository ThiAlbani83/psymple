import { randomUUID } from "node:crypto";
import { env } from "../config/env.js";
import { Appointment } from "../models/Appointment.js";
import { Communication } from "../models/Communication.js";
import { Patient } from "../models/Patient.js";
import { Account } from "../models/Account.js";
import { PatientPackage } from "../models/PatientPackage.js";
import { FinancialEntry } from "../models/FinancialEntry.js";

const minute = 60 * 1000;
const hour = 60 * minute;

export function appointmentStartsAt(appointment) {
  return new Date(`${appointment.date}T${appointment.time}:00-03:00`);
}

function formatAppointmentDate(appointment) {
  const [year, month, day] = appointment.date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
  });
}

function reminderLinks(appointment) {
  const baseUrl = `${env.frontendUrl.replace(/\/$/, "")}/agendamento/${appointment.confirmationToken}`;
  return {
    confirm: `${baseUrl}?acao=confirmar`,
    reschedule: `${baseUrl}?acao=reagendar`,
  };
}

function money(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value || 0));
}

function buildMessage(appointment, patient, kind, payment) {
  const date = formatAppointmentDate(appointment);
  const links = reminderLinks(appointment);
  const recipient = patient.isMinor ? patient.legalGuardian?.name : patient.name;
  const greeting = recipient ? `Olá, ${recipient}.` : "Olá.";

  if (kind === "unconfirmed_alert") {
    return `A consulta de ${patient.name} em ${date} às ${appointment.time} ainda não foi confirmada.`;
  }

  const session =
    appointment.modality === "Online"
      ? `Lembrete da sessão online de ${date} às ${appointment.time}.`
      : `Lembrete da sessão de ${date} às ${appointment.time}.`;

  return [
    greeting,
    session,
    ...(appointment.modality === "Online" && appointment.onlineMeetingUrl
      ? [`Acesse a sessão: ${appointment.onlineMeetingUrl}`]
      : []),
    ...(payment?.amount > 0
      ? [`Valor da ${payment.label || "sessão"}: ${money(payment.amount)}`]
      : []),
    ...(payment?.pixKey && payment?.amount > 0
      ? [
          `Pagamento: Pix`,
          `Chave: ${payment.pixKey}`,
          ...(payment.pixRecipientName
            ? [`Titular: ${payment.pixRecipientName}`]
            : []),
        ]
      : []),
    `Confirmar: ${links.confirm}`,
    `Solicitar reagendamento: ${links.reschedule}`,
  ].join("\n");
}

async function paymentDetails(appointment) {
  const account = await Account.findOne({ ownerId: appointment.ownerId });
  if (appointment.packageId) {
    const packageItem = await PatientPackage.findById(appointment.packageId);
    const pendingPackagePayment =
      (packageItem?.totalAmount || 0) - (packageItem?.paidAmount || 0);
    const pendingInstallment = await FinancialEntry.findOne({
      ownerId: appointment.ownerId,
      packageId: appointment.packageId,
      status: "pending",
    }).sort({ dueDate: 1 });
    return {
      amount: pendingInstallment?.amount || pendingPackagePayment,
      label: packageItem?.name
        ? `sessão do pacote ${packageItem.name}`
        : "sessão do pacote",
      pixKey: account?.pixKey,
      pixRecipientName: account?.pixRecipientName,
    };
  }

  const entry = await FinancialEntry.findOne({
    ownerId: appointment.ownerId,
    appointmentId: appointment._id,
  }).sort({ createdAt: -1 });
  if (entry && entry.status !== "pending") {
    return {
      amount: 0,
      label: "sessão",
      pixKey: account?.pixKey,
      pixRecipientName: account?.pixRecipientName,
    };
  }
  return {
    amount: entry?.amount || appointment.feeAmount || 0,
    label: "sessão",
    pixKey: account?.pixKey,
    pixRecipientName: account?.pixRecipientName,
  };
}

function normalizeBrazilianPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.startsWith("55")) return digits;
  return `55${digits}`;
}

function whatsappUrl(patient, message) {
  const phone = patient.isMinor
    ? patient.legalGuardian?.phone
    : patient.phone;
  return `https://wa.me/${normalizeBrazilianPhone(phone)}?text=${encodeURIComponent(message)}`;
}

async function prepareCommunication(appointment, kind) {
  const patient = await Patient.findOne({
    _id: appointment.patientId,
    ownerId: appointment.ownerId,
  });
  if (!patient) return null;

  const payment = await paymentDetails(appointment);
  const message = buildMessage(appointment, patient, kind, payment);
  const notificationKey = `${appointment.id}:${kind}`;
  const communication = {
    ownerId: appointment.ownerId,
    patientId: appointment.patientId,
    appointmentId: appointment._id,
    notificationKey,
    kind,
    channel: kind === "unconfirmed_alert" ? "system" : "whatsapp",
    message,
  };

  if (kind === "unconfirmed_alert") {
    await Appointment.updateOne(
      { _id: appointment._id },
      { unconfirmedAlertAt: new Date() },
    );
    return Communication.findOneAndUpdate(
      { notificationKey },
      { ...communication, status: "sent" },
      { upsert: true, new: true },
    );
  }

  if (!patient.whatsappConsent) {
    return Communication.findOneAndUpdate(
      { notificationKey },
      {
        ...communication,
        status: "skipped",
        providerResponse: "Consentimento para WhatsApp não registrado ou revogado.",
      },
      { upsert: true, new: true },
    );
  }

  return Communication.findOneAndUpdate(
    { notificationKey },
    {
      ...communication,
      status: "prepared",
      providerResponse:
        "Mensagem preparada. Aguardando o profissional abrir o WhatsApp.",
    },
    { upsert: true, new: true },
  );
}

export async function getWhatsAppDraft(appointment) {
  const patient = await Patient.findOne({
    _id: appointment.patientId,
    ownerId: appointment.ownerId,
  });
  if (!patient) return null;
  if (!patient.whatsappConsent) {
    throw new Error(
      "Registre o consentimento para WhatsApp antes de preparar o lembrete.",
    );
  }

  const phone = patient.isMinor
    ? patient.legalGuardian?.phone
    : patient.phone;
  if (!phone) {
    throw new Error("O paciente não possui telefone cadastrado.");
  }

  const payment = await paymentDetails(appointment);
  const message = buildMessage(appointment, patient, "manual", payment);
  return {
    message,
    whatsappUrl: whatsappUrl(patient, message),
  };
}

export async function openManualReminder(appointment) {
  const draft = await getWhatsAppDraft(appointment);
  if (!draft) return null;

  const communication = await Communication.create({
    ownerId: appointment.ownerId,
    patientId: appointment.patientId,
    appointmentId: appointment._id,
    notificationKey: `${appointment.id}:manual:${randomUUID()}`,
    kind: "manual",
    channel: "whatsapp",
    status: "opened",
    message: draft.message,
    providerResponse:
      "WhatsApp aberto pelo profissional. O app não confirma o envio ou a entrega.",
  });

  return { ...communication.toJSON(), whatsappUrl: draft.whatsappUrl };
}

export async function processReminderQueue() {
  const now = new Date();
  const appointments = await Appointment.find({
    status: "Agendado",
    reminderEnabled: true,
  })
    .select("+confirmationToken")
    .sort({ date: 1, time: 1 });

  for (const appointment of appointments) {
    const remaining = appointmentStartsAt(appointment).getTime() - now.getTime();
    let kind = null;

    if (remaining <= 2 * hour && remaining > 0) {
      kind = appointment.modality === "Online" ? "online_2h" : "reminder_2h";
    } else if (remaining <= 24 * hour && remaining > 0) {
      kind = "reminder_24h";
    }

    if (kind) {
      await prepareCommunication(appointment, kind);
    }

    if (
      remaining <= 12 * hour &&
      remaining > 0 &&
      appointment.confirmationStatus === "pending" &&
      !appointment.unconfirmedAlertAt
    ) {
      await prepareCommunication(appointment, "unconfirmed_alert");
    }
  }
}

let notificationTimer;

export function startNotificationProcessor() {
  if (notificationTimer) return;

  const run = () => {
    processReminderQueue().catch((error) => {
      console.error("Falha ao preparar lembretes:", error);
    });
  };

  run();
  notificationTimer = setInterval(
    run,
    Math.max(30 * 1000, env.notificationProcessorIntervalMs),
  );
  notificationTimer.unref?.();
}
