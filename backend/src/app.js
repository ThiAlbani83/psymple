import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import { env } from "./config/env.js";
import protectedRoutes from "./routes/protected.js";
import patientRoutes from "./routes/patients.js";
import appointmentRoutes from "./routes/appointments.js";
import appointmentResponseRoutes from "./routes/appointmentResponses.js";
import scheduleManagementRoutes from "./routes/scheduleManagement.js";
import clinicalTemplateRoutes from "./routes/clinicalTemplates.js";
import anamnesisTemplateRoutes from "./routes/anamnesisTemplates.js";
import financeRoutes from "./routes/finance.js";
import reportRoutes from "./routes/reports.js";

export const app = express();

app.use(
  cors({
    exposedHeaders: ["Content-Disposition"],
    origin(origin, callback) {
      if (!origin || env.corsAllowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Origem não permitida pelo CORS."));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "3mb" }));
app.use(clerkMiddleware());

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use("/api", protectedRoutes);
app.use("/api/appointment-responses", appointmentResponseRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/schedule", scheduleManagementRoutes);
app.use("/api/clinical-templates", clinicalTemplateRoutes);
app.use("/api/anamnesis-templates", anamnesisTemplateRoutes);
app.use("/api/finance", financeRoutes);
app.use("/api/reports", reportRoutes);

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ error: "Erro interno do servidor" });
});
