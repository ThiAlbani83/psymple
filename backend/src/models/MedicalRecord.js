import mongoose from "mongoose";

const therapeuticGoalSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["Em andamento", "Alcançado", "Pausado"],
      default: "Em andamento",
    },
    targetDate: {
      type: String,
      default: "",
      match: /^$|^\d{4}-\d{2}-\d{2}$/,
    },
  },
  { _id: false },
);

const treatmentMilestoneSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  },
  { _id: false },
);

const medicalRecordSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    chiefComplaint: { type: String, trim: true, default: "" },
    evolution: { type: String, trim: true, default: "" },
    treatmentPlan: { type: String, trim: true, default: "" },
    therapeuticGoals: {
      type: [therapeuticGoalSchema],
      default: [],
    },
    milestones: {
      type: [treatmentMilestoneSchema],
      default: [],
    },
  },
  { timestamps: true },
);

medicalRecordSchema.index(
  { ownerId: 1, patientId: 1 },
  { unique: true },
);

medicalRecordSchema.set("toJSON", {
  transform(_document, record) {
    record.id = record._id.toString();
    delete record._id;
    delete record.__v;
    delete record.ownerId;
    delete record.patientId;
    return record;
  },
});

export const MedicalRecord = mongoose.model(
  "MedicalRecord",
  medicalRecordSchema,
);
