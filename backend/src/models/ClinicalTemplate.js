import mongoose from "mongoose";

const templateFieldSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    content: { type: String, trim: true, default: "" },
    order: { type: Number, default: 0 },
  },
  { _id: false },
);

const clinicalTemplateSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    approach: {
      type: String,
      enum: [
        "TCC",
        "Psicanálise",
        "Humanista",
        "Infantil",
        "Primeira consulta",
        "Avaliação de alta",
        "Personalizado",
      ],
      default: "Personalizado",
    },
    summary: { type: String, trim: true, default: "" },
    interventions: { type: String, trim: true, default: "" },
    observations: { type: String, trim: true, default: "" },
    plan: { type: String, trim: true, default: "" },
    fields: { type: [templateFieldSchema], default: [] },
    isPreset: { type: Boolean, default: false },
  },
  { timestamps: true },
);

clinicalTemplateSchema.index({ ownerId: 1, name: 1 }, { unique: true });

clinicalTemplateSchema.set("toJSON", {
  transform(_document, template) {
    template.id = template._id.toString();
    delete template._id;
    delete template.__v;
    delete template.ownerId;
    return template;
  },
});

export const ClinicalTemplate = mongoose.model(
  "ClinicalTemplate",
  clinicalTemplateSchema,
);
