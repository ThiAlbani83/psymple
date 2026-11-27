import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const appointmentSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    time: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },
    modality: {
      type: String,
      enum: ["Presencial", "Online"],
      required: true,
    },
    status: {
      type: String,
      enum: ["Agendado", "Realizado", "Falta", "Cancelado"],
      default: "Agendado",
    },
    completedAt: { type: Date },
    notes: { type: String, trim: true, default: "" },
    onlineMeetingUrl: { type: String, trim: true, default: "" },
    reminderEnabled: { type: Boolean, default: false },
    reminderChannel: {
      type: String,
      enum: ["whatsapp"],
      default: "whatsapp",
    },
    confirmationStatus: {
      type: String,
      enum: ["pending", "confirmed", "reschedule_requested"],
      default: "pending",
    },
    confirmationAt: { type: Date },
    confirmationToken: {
      type: String,
      default: () => randomUUID(),
      select: false,
      index: { unique: true },
    },
    confirmationNote: { type: String, trim: true, default: "" },
    unconfirmedAlertAt: { type: Date },
  },
  { timestamps: true },
);

appointmentSchema.index(
  { ownerId: 1, date: 1, time: 1 },
  { unique: true },
);

appointmentSchema.set("toJSON", {
  transform(_document, appointment) {
    appointment.id = appointment._id.toString();
    appointment.patientId = appointment.patientId.toString();
    delete appointment._id;
    delete appointment.__v;
    delete appointment.ownerId;
    delete appointment.confirmationToken;
    return appointment;
  },
});

export const Appointment = mongoose.model("Appointment", appointmentSchema);
