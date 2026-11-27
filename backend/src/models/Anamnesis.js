import mongoose from "mongoose";

const answerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    prompt: { type: String, required: true, trim: true },
    answer: { type: String, trim: true, default: "" },
  },
  { _id: false },
);

const anamnesisSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    templateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AnamnesisTemplate",
      default: null,
    },
    templateName: { type: String, required: true, trim: true },
    sections: { type: [answerSchema], default: [] },
  },
  { timestamps: true },
);

anamnesisSchema.index({ ownerId: 1, patientId: 1, createdAt: -1 });

anamnesisSchema.set("toJSON", {
  transform(_document, anamnesis) {
    anamnesis.id = anamnesis._id.toString();
    if (anamnesis.templateId) {
      anamnesis.templateId = anamnesis.templateId.toString();
    }
    delete anamnesis._id;
    delete anamnesis.__v;
    delete anamnesis.ownerId;
    delete anamnesis.patientId;
    return anamnesis;
  },
});

export const Anamnesis = mongoose.model("Anamnesis", anamnesisSchema);
