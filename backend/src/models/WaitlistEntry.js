import mongoose from "mongoose";

const waitlistEntrySchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    preferredDays: [{ type: Number, min: 0, max: 6 }],
    preferredPeriod: {
      type: String,
      enum: ["morning", "afternoon", "evening", "any"],
      default: "any",
    },
    modality: {
      type: String,
      enum: ["Presencial", "Online", "Qualquer"],
      default: "Qualquer",
    },
    notes: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["waiting", "offered", "scheduled", "removed"],
      default: "waiting",
    },
    offeredAppointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      default: null,
    },
  },
  { timestamps: true },
);

waitlistEntrySchema.index(
  { ownerId: 1, patientId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "waiting" },
  },
);

waitlistEntrySchema.set("toJSON", {
  transform(_document, entry) {
    entry.id = entry._id.toString();
    entry.patientId = entry.patientId.toString();
    if (entry.offeredAppointmentId) {
      entry.offeredAppointmentId = entry.offeredAppointmentId.toString();
    }
    delete entry._id;
    delete entry.__v;
    delete entry.ownerId;
    return entry;
  },
});

export const WaitlistEntry = mongoose.model(
  "WaitlistEntry",
  waitlistEntrySchema,
);
