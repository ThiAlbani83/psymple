import mongoose from "mongoose";

const packageSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    sessionsTotal: { type: Number, required: true, min: 1, max: 120 },
    sessionsUsed: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    purchasedAt: { type: String, required: true },
    validUntil: { type: String, default: "" },
    status: {
      type: String,
      enum: ["active", "completed", "expired"],
      default: "active",
    },
  },
  { timestamps: true },
);

packageSchema.set("toJSON", {
  transform(_document, item) {
    item.id = item._id.toString();
    item.patientId = item.patientId.toString();
    delete item._id;
    delete item.__v;
    delete item.ownerId;
    return item;
  },
});

export const PatientPackage = mongoose.model("PatientPackage", packageSchema);
