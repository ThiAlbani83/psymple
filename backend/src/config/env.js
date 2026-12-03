function requireEnvironmentVariable(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`A variável de ambiente ${name} é obrigatória.`);
  }

  return value;
}

export const env = {
  port: Number(process.env.PORT || 3001),
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  corsAllowedOrigins: (
    process.env.CORS_ALLOWED_ORIGINS || process.env.FRONTEND_URL
      ? (process.env.CORS_ALLOWED_ORIGINS || process.env.FRONTEND_URL)
          .split(",")
          .map((origin) => origin.trim())
          .filter(Boolean)
      : ["http://localhost:5173"]
  ),
  mongoDbUri: requireEnvironmentVariable("MONGODB_URI"),
  clerkPublishableKey: requireEnvironmentVariable("CLERK_PUBLISHABLE_KEY"),
  clerkSecretKey: requireEnvironmentVariable("CLERK_SECRET_KEY"),
  notificationProcessorIntervalMs: Number(
    process.env.NOTIFICATION_PROCESSOR_INTERVAL_MS || 60000,
  ),
  unlimitedTrialUserIds: (process.env.UNLIMITED_TRIAL_USER_IDS || "")
    .split(",")
    .map((userId) => userId.trim())
    .filter(Boolean),
};
