import mongoose from "mongoose";

const legalGuardianSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    relation: { type: String, required: true, trim: true },
    cpf: { type: String, required: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
  },
  { _id: false },
);

const patientSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    initials: { type: String, required: true },
    cpf: { type: String, required: true },
    birthDate: { type: Date, required: true },
    isMinor: { type: Boolean, default: false },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    legalGuardian: legalGuardianSchema,
    modality: {
      type: String,
      enum: ["Presencial", "Online"],
      default: "Presencial",
    },
    status: {
      type: String,
      enum: ["Ativo", "Aguardando", "Inativo"],
      default: "Ativo",
    },
    notes: { type: String, trim: true, default: "" },
    whatsappConsent: { type: Boolean, default: false },
    whatsappConsentAt: { type: Date, default: null },
  },
  { timestamps: true },
);

patientSchema.index({ ownerId: 1, cpf: 1 }, { unique: true });

patientSchema.set("toJSON", {
  transform(_document, patient) {
    patient.id = patient._id.toString();
    delete patient._id;
    delete patient.__v;
    delete patient.cpf;
    delete patient.ownerId;

    if (patient.legalGuardian) {
      delete patient.legalGuardian.cpf;
    }

    return patient;
  },
});

export const Patient = mongoose.model("Patient", patientSchema);
