import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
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
      index: { unique: true, sparse: true },
    },
    date: { type: Date, required: true },
    time: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },
    type: {
      type: String,
      enum: ["Presencial", "Online"],
      required: true,
    },
    summary: { type: String, trim: true, default: "" },
    interventions: { type: String, trim: true, default: "" },
    observations: { type: String, trim: true, default: "" },
    plan: { type: String, trim: true, default: "" },
    customFields: {
      type: [
        new mongoose.Schema(
          {
            key: { type: String, required: true, trim: true },
            label: { type: String, required: true, trim: true },
            value: { type: String, trim: true, default: "" },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    templateFieldKeys: { type: [String], default: [] },
    archived: { type: Boolean, default: true },
  },
  { timestamps: true },
);

sessionSchema.index({ ownerId: 1, patientId: 1, date: -1, time: -1 });

sessionSchema.set("toJSON", {
  transform(_document, session) {
    session.id = session._id.toString();
    delete session._id;
    delete session.__v;
    delete session.ownerId;
    delete session.patientId;
    return session;
  },
});

export const Session = mongoose.model("Session", sessionSchema);
