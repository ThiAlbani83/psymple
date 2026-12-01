import mongoose from "mongoose";

const legalAcceptanceSchema = new mongoose.Schema(
  {
    termsVersion: { type: String, required: true },
    privacyVersion: { type: String, required: true },
    marketingConsent: { type: Boolean, required: true, default: false },
    acceptedAt: { type: Date, required: true, default: Date.now },
    source: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const dataExportSchema = new mongoose.Schema(
  {
    requestedAt: { type: Date, required: true, default: Date.now },
    format: { type: String, required: true, default: "json" },
    recordCounts: { type: Map, of: Number, default: {} },
  },
  { _id: false },
);

const accountSchema = new mongoose.Schema(
  {
    ownerId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    trialStartedAt: { type: Date, default: null },
    trialEndsAt: { type: Date, default: null },
    subscriptionStatus: {
      type: String,
      enum: ["trialing", "active", "past_due", "canceled"],
      default: "trialing",
    },
    subscriptionEndsAt: { type: Date, default: null },
    pixKey: { type: String, trim: true, default: "" },
    pixRecipientName: { type: String, trim: true, default: "" },
    professionalName: { type: String, trim: true, default: "" },
    professionalRegistration: { type: String, trim: true, default: "" },
    professionalDocument: { type: String, trim: true, default: "" },
    professionalAddress: { type: String, trim: true, default: "" },
    legalAcceptances: { type: [legalAcceptanceSchema], default: [] },
    dataExports: { type: [dataExportSchema], default: [] },
  },
  { timestamps: true },
);

export const Account = mongoose.model("Account", accountSchema);
