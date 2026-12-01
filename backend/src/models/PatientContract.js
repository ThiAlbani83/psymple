import mongoose from "mongoose";

const signatureSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["professional", "patient", "guardian"],
      required: true,
    },
    fullName: { type: String, required: true, trim: true, maxlength: 160 },
    signedAt: { type: Date, required: true },
    method: {
      type: String,
      enum: ["electronic", "presential"],
      required: true,
    },
    acknowledgment: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const patientContractSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, required: true, trim: true, maxlength: 28000 },
    version: { type: Number, required: true, min: 1, default: 1 },
    signatureMethod: {
      type: String,
      enum: ["electronic", "presential"],
      required: true,
      default: "electronic",
    },
    status: {
      type: String,
      enum: [
        "draft",
        "pending_signatures",
        "awaiting_signed_document",
        "signed",
      ],
      default: "draft",
    },
    professionalName: { type: String, trim: true, maxlength: 160, default: "" },
    professionalRegistration: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    patientName: { type: String, required: true, trim: true, maxlength: 160 },
    guardianName: { type: String, trim: true, maxlength: 160, default: "" },
    issuedAt: { type: Date, required: true, default: Date.now },
    signatures: { type: [signatureSchema], default: [] },
    signedFileName: { type: String, trim: true, maxlength: 200, default: "" },
    signedFileMimeType: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    signedFileSize: { type: Number, min: 0, default: 0 },
    signedFileData: { type: String, select: false, default: "" },
    signedFileUploadedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

patientContractSchema.index({ ownerId: 1, patientId: 1, createdAt: -1 });

patientContractSchema.set("toJSON", {
  transform(_document, contract) {
    contract.id = contract._id.toString();
    delete contract._id;
    delete contract.__v;
    delete contract.ownerId;
    delete contract.patientId;
  },
});

export const PatientContract = mongoose.model(
  "PatientContract",
  patientContractSchema,
);
