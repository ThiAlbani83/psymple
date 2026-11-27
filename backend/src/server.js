import "dotenv/config";
import { app } from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { startNotificationProcessor } from "./services/notificationService.js";
import mongoose from "mongoose";

await connectDatabase();

const server = app.listen(env.port, () => {
  console.log(`API disponível na porta ${env.port}`);
  startNotificationProcessor();
});

function shutdown(signal) {
  console.log(`Recebido ${signal}; encerrando a API.`);
  server.close(async (error) => {
    try {
      await mongoose.disconnect();
    } catch (disconnectError) {
      console.error("Falha ao encerrar o MongoDB:", disconnectError);
    }
    process.exit(error ? 1 : 0);
  });
}

process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));
