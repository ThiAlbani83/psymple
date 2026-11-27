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
    const name = String(request.body.name || "").trim();
    if (!name) {
      return response.status(400).json({ error: "Informe o nome do modelo." });
    }
    const template = await ClinicalTemplate.create({
      ownerId: userId,
      name,
      approach: request.body.approach || "Personalizado",
      summary: String(request.body.summary || "").trim(),
      interventions: String(request.body.interventions || "").trim(),
      observations: String(request.body.observations || "").trim(),
      plan: String(request.body.plan || "").trim(),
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
    template.name = String(request.body.name || "").trim();
    template.approach = request.body.approach || "Personalizado";
    template.summary = String(request.body.summary || "").trim();
    template.interventions = String(request.body.interventions || "").trim();
    template.observations = String(request.body.observations || "").trim();
    template.plan = String(request.body.plan || "").trim();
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
