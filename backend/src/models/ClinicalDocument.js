import mongoose from "mongoose";

const clinicalDocumentSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "Laudo psicológico",
        "Atestado",
        "Declaração",
        "Encaminhamento",
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, required: true, trim: true, maxlength: 30000 },
    issuedAt: { type: Date, required: true, default: Date.now },
    professionalName: { type: String, trim: true, maxlength: 160, default: "" },
    professionalRegistration: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    professionalDocument: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    professionalAddress: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
  },
  { timestamps: true },
);

clinicalDocumentSchema.index({ ownerId: 1, patientId: 1, issuedAt: -1 });

clinicalDocumentSchema.set("toJSON", {
  transform(_document, document) {
    document.id = document._id.toString();
    delete document._id;
    delete document.__v;
    delete document.ownerId;
    delete document.patientId;
  },
});

export const ClinicalDocument = mongoose.model(
  "ClinicalDocument",
  clinicalDocumentSchema,
);
