import mongoose from "mongoose";
import { env } from "./env.js";
import { Appointment } from "../models/Appointment.js";
import { randomUUID } from "node:crypto";
import { FinancialEntry } from "../models/FinancialEntry.js";

export async function connectDatabase() {
  await mongoose.connect(env.mongoDbUri);
  const indexes = await Appointment.collection.indexes();
  const legacy = indexes.find(
    (index) => index.name === "ownerId_1_date_1_time_1",
  );
  if (legacy) {
    await Appointment.collection.dropIndex(legacy.name);
  }

  const tokenIndex = indexes.find(
    (index) => index.name === "confirmationToken_1",
  );
  if (tokenIndex && !tokenIndex.sparse) {
    await Appointment.collection.dropIndex(tokenIndex.name);
  }

  const appointmentsWithoutToken = await Appointment.find({
    $or: [
      { confirmationToken: null },
      { confirmationToken: { $exists: false } },
      { confirmationToken: "" },
    ],
  }).select("+confirmationToken _id");
  for (const appointment of appointmentsWithoutToken) {
    await Appointment.updateOne(
      { _id: appointment._id },
      { $set: { confirmationToken: randomUUID() } },
    );
  }

  await Appointment.syncIndexes();
  const financialIndexes = await FinancialEntry.collection.indexes();
  const legacyFinancialIndex = financialIndexes.find(
    (index) => index.name === "ownerId_1_appointmentId_1_kind_1",
  );
  if (legacyFinancialIndex) {
    await FinancialEntry.collection.dropIndex(legacyFinancialIndex.name);
  }
  await FinancialEntry.syncIndexes();
  console.log("MongoDB conectado");
}
