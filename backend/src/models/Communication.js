import mongoose from "mongoose";

const communicationSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
      index: true,
    },
    kind: {
      type: String,
      enum: ["reminder_24h", "reminder_2h", "online_2h", "unconfirmed_alert", "manual"],
      required: true,
    },
    notificationKey: {
      type: String,
      required: true,
      unique: true,
    },
    channel: {
      type: String,
      enum: ["email", "whatsapp", "sms", "system"],
      required: true,
    },
    status: {
      type: String,
      enum: ["prepared", "opened", "sent", "skipped", "failed"],
      required: true,
    },
    message: { type: String, required: true },
    providerResponse: { type: String, default: "" },
  },
  { timestamps: true },
);

communicationSchema.set("toJSON", {
  transform(_document, communication) {
    communication.id = communication._id.toString();
    delete communication._id;
    delete communication.__v;
    delete communication.ownerId;
    delete communication.notificationKey;
    return communication;
  },
});

export const Communication = mongoose.model(
  "Communication",
  communicationSchema,
);
