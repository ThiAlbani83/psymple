import mongoose from "mongoose";

const appointmentSeriesSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    frequency: {
      type: String,
      enum: ["weekly", "biweekly", "monthly"],
      required: true,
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
    paused: { type: Boolean, default: false },
    pausedFrom: { type: String, default: "" },
    pausedUntil: { type: String, default: "" },
  },
  { timestamps: true },
);

appointmentSeriesSchema.set("toJSON", {
  transform(_document, series) {
    series.id = series._id.toString();
    series.patientId = series.patientId.toString();
    delete series._id;
    delete series.__v;
    delete series.ownerId;
    return series;
  },
});

export const AppointmentSeries = mongoose.model(
  "AppointmentSeries",
  appointmentSeriesSchema,
);
