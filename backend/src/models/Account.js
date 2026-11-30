import mongoose from "mongoose";

const accountSchema = new mongoose.Schema(
  {
    ownerId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    trialStartedAt: { type: Date, required: true },
    trialEndsAt: { type: Date, required: true },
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
  },
  { timestamps: true },
);

export const Account = mongoose.model("Account", accountSchema);
