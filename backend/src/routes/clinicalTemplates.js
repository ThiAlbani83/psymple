import { Router } from "express";
import { getAuth } from "@clerk/express";
import mongoose from "mongoose";
import { ClinicalTemplate } from "../models/ClinicalTemplate.js";
import { requireApiAuth } from "../middleware/requireApiAuth.js";
import { requireEntitlement } from "../middleware/requireEntitlement.js";
import { ensureClinicalPresets } from "../services/clinicalTemplateService.js";

const router = Router();

router.use(requireApiAuth);
router.use(requireEntitlement);

function templateInput(body) {
  const fields = Array.isArray(body.fields)
    ? body.fields.map((field, index) => ({
        key:
          String(field.key || "")
            .trim()
            .replace(/\s+/g, "_")
            .toLowerCase() || `campo_${index + 1}`,
        label: String(field.label || "").trim(),
        content: String(field.content || "").trim(),
        order: index,
      }))
    : [];
  if (
    fields.length === 0 ||
    fields.some((field) => !field.label) ||
    new Set(fields.map((field) => field.key)).size !== fields.length
  ) {
    throw new mongoose.Error.ValidationError();
  }
  return {
    name: String(body.name || "").trim(),
    approach: body.approach || "Personalizado",
    summary: String(body.summary || "").trim(),
    interventions: String(body.interventions || "").trim(),
    observations: String(body.observations || "").trim(),
    plan: String(body.plan || "").trim(),
    fields,
  };
}

router.get("/", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    await ensureClinicalPresets(userId);
    const templates = await ClinicalTemplate.find({ ownerId: userId }).sort({
      isPreset: -1,
      approach: 1,
      name: 1,
    });
    response.json(templates);
  } catch (error) {
    next(error);
  }
});

router.post("/", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const data = templateInput(request.body);
    const name = data.name;
    if (!name) {
      return response.status(400).json({ error: "Informe o nome do modelo." });
    }
    const template = await ClinicalTemplate.create({
      ownerId: userId,
      ...data,
      isPreset: false,
    });
    response.status(201).json(template);
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ error: "Já existe um modelo com este nome." });
    }
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({ error: "Dados do modelo inválidos." });
    }
    next(error);
  }
});

router.patch("/:templateId", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const template = await ClinicalTemplate.findOne({
      _id: request.params.templateId,
      ownerId: userId,
      isPreset: false,
    });
    if (!template) {
      return response.status(404).json({ error: "Modelo personalizado não encontrado." });
    }
    Object.assign(template, templateInput(request.body));
    await template.save();
    response.json(template);
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ error: "Já existe um modelo com este nome." });
    }
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({ error: "Dados do modelo inválidos." });
    }
    next(error);
  }
});

router.delete("/:templateId", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const template = await ClinicalTemplate.findOneAndDelete({
      _id: request.params.templateId,
      ownerId: userId,
      isPreset: false,
    });
    if (!template) {
      return response.status(404).json({ error: "Modelo personalizado não encontrado." });
    }
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
