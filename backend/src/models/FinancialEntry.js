import mongoose from "mongoose";

const entrySchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      default: null,
      index: true,
    },
    packageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PatientPackage",
      default: null,
      index: true,
    },
    description: { type: String, required: true, trim: true },
    kind: {
      type: String,
      enum: ["session", "cancellation", "package"],
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    dueDate: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "paid", "waived"],
      default: "pending",
    },
    paidAt: { type: Date, default: null },
    paymentMethod: { type: String, trim: true, default: "" },
    receiptNumber: { type: String, default: "", index: true },
  },
  { timestamps: true },
);

entrySchema.index(
  { ownerId: 1, appointmentId: 1, kind: 1 },
  {
    unique: true,
    name: "appointment_financial_entry",
    partialFilterExpression: {
      appointmentId: { $type: "objectId" },
    },
  },
);

entrySchema.index(
  { ownerId: 1, packageId: 1, status: 1 },
  { name: "package_financial_status" },
);

entrySchema.set("toJSON", {
  transform(_document, entry) {
    entry.id = entry._id.toString();
    entry.patientId = entry.patientId.toString();
    if (entry.appointmentId) entry.appointmentId = entry.appointmentId.toString();
    if (entry.packageId) entry.packageId = entry.packageId.toString();
    delete entry._id;
    delete entry.__v;
    delete entry.ownerId;
    return entry;
  },
});

export const FinancialEntry = mongoose.model("FinancialEntry", entrySchema);
