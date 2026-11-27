import mongoose from "mongoose";

const sectionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    prompt: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const anamnesisTemplateSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, default: "" },
    audience: {
      type: String,
      enum: ["Adulto", "Adolescente", "Criança", "Família", "Personalizado"],
      default: "Personalizado",
    },
    sections: {
      type: [sectionSchema],
      validate: {
        validator: (sections) => sections.length >= 1,
        message: "O modelo precisa ter pelo menos uma seção.",
      },
    },
    isPreset: { type: Boolean, default: false },
  },
  { timestamps: true },
);

anamnesisTemplateSchema.index({ ownerId: 1, name: 1 }, { unique: true });

anamnesisTemplateSchema.set("toJSON", {
  transform(_document, template) {
    template.id = template._id.toString();
    delete template._id;
    delete template.__v;
    delete template.ownerId;
    return template;
  },
});

export const AnamnesisTemplate = mongoose.model(
  "AnamnesisTemplate",
  anamnesisTemplateSchema,
);
