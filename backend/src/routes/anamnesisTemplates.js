import { Router } from "express";
import { getAuth } from "@clerk/express";
import mongoose from "mongoose";
import { AnamnesisTemplate } from "../models/AnamnesisTemplate.js";
import { requireApiAuth } from "../middleware/requireApiAuth.js";
import { requireEntitlement } from "../middleware/requireEntitlement.js";
import { ensureAnamnesisPresets } from "../services/anamnesisTemplateService.js";

const router = Router();

router.use(requireApiAuth);
router.use(requireEntitlement);

function input(body) {
  return {
    name: String(body.name || "").trim(),
    description: String(body.description || "").trim(),
    audience: body.audience || "Personalizado",
    sections: Array.isArray(body.sections)
      ? body.sections.map((section) => ({
          title: String(section?.title || "").trim(),
          prompt: String(section?.prompt || "").trim(),
        }))
      : [],
  };
}

router.get("/", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    await ensureAnamnesisPresets(userId);
    response.json(
      await AnamnesisTemplate.find({ ownerId: userId }).sort({
        isPreset: -1,
        name: 1,
      }),
    );
  } catch (error) {
    next(error);
  }
});

router.post("/", async (request, response, next) => {
  try {
    const { userId } = getAuth(request);
    const data = input(request.body);
    if (!data.name || data.sections.length === 0) {
      return response.status(400).json({
        error: "Informe o nome e ao menos uma seção para o modelo.",
      });
    }
    response
      .status(201)
      .json(
        await AnamnesisTemplate.create({ ownerId: userId, ...data, isPreset: false }),
      );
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
    const data = input(request.body);
    if (!data.name || data.sections.length === 0) {
      return response.status(400).json({
        error: "Informe o nome e ao menos uma seção para o modelo.",
      });
    }
    const template = await AnamnesisTemplate.findOneAndUpdate(
      {
        _id: request.params.templateId,
        ownerId: userId,
        isPreset: false,
      },
      data,
      { new: true, runValidators: true },
    );
    if (!template) {
      return response.status(404).json({
        error: "Modelo personalizado não encontrado.",
      });
    }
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
    const template = await AnamnesisTemplate.findOneAndDelete({
      _id: request.params.templateId,
      ownerId: userId,
      isPreset: false,
    });
    if (!template) {
      return response.status(404).json({
        error: "Modelo personalizado não encontrado.",
      });
    }
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
