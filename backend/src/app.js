import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import { env } from "./config/env.js";
import protectedRoutes from "./routes/protected.js";
import patientRoutes from "./routes/patients.js";
import appointmentRoutes from "./routes/appointments.js";
import appointmentResponseRoutes from "./routes/appointmentResponses.js";

export const app = express();

app.use(
  cors({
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
app.use(express.json());
app.use(clerkMiddleware());

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use("/api", protectedRoutes);
app.use("/api/appointment-responses", appointmentResponseRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/appointments", appointmentRoutes);

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ error: "Erro interno do servidor" });
});
