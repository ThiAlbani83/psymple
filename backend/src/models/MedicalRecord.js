import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const goalReviewSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    value: { type: Number, required: true, min: 0, max: 10 },
    note: { type: String, trim: true, default: "" },
    sessionId: { type: String, default: "" },
  },
  { _id: false },
);

const therapeuticGoalSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => randomUUID(), required: true },
    description: { type: String, required: true, trim: true },
    indicator: { type: String, trim: true, default: "" },
    baseline: { type: Number, min: 0, max: 10, default: null },
    targetValue: { type: Number, min: 0, max: 10, default: null },
    unit: { type: String, trim: true, default: "/10" },
    reviewEveryDays: { type: Number, min: 1, max: 365, default: 30 },
    status: {
      type: String,
      enum: ["Não iniciado", "Em andamento", "Alcançado", "Pausado"],
      default: "Não iniciado",
    },
    targetDate: {
      type: String,
      default: "",
      match: /^$|^\d{4}-\d{2}-\d{2}$/,
    },
    reviews: { type: [goalReviewSchema], default: [] },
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
