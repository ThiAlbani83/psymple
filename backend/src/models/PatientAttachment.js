import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    category: {
      type: String,
      enum: ["Encaminhamento", "Laudo", "Exame", "Declaração", "Outro"],
      default: "Outro",
    },
    mimeType: { type: String, required: true, maxlength: 120 },
    size: { type: Number, required: true, min: 1, max: 2 * 1024 * 1024 },
    data: { type: String, required: true, select: false },
    notes: { type: String, trim: true, maxlength: 1000, default: "" },
  },
  { timestamps: true },
);

attachmentSchema.index({ ownerId: 1, patientId: 1, createdAt: -1 });

attachmentSchema.set("toJSON", {
  transform(_document, attachment) {
    attachment.id = attachment._id.toString();
    delete attachment._id;
    delete attachment.__v;
    delete attachment.ownerId;
    delete attachment.patientId;
  },
});

export const PatientAttachment = mongoose.model(
  "PatientAttachment",
  attachmentSchema,
);
