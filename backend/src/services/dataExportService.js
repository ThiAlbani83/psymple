import { Account } from "../models/Account.js";
import { Anamnesis } from "../models/Anamnesis.js";
import { AnamnesisTemplate } from "../models/AnamnesisTemplate.js";
import { Appointment } from "../models/Appointment.js";
import { AppointmentSeries } from "../models/AppointmentSeries.js";
import { ClinicalDocument } from "../models/ClinicalDocument.js";
import { ClinicalTemplate } from "../models/ClinicalTemplate.js";
import { Communication } from "../models/Communication.js";
import { FinancialEntry } from "../models/FinancialEntry.js";
import { MedicalRecord } from "../models/MedicalRecord.js";
import { Patient } from "../models/Patient.js";
import { PatientAttachment } from "../models/PatientAttachment.js";
import { PatientContract } from "../models/PatientContract.js";
import { PatientPackage } from "../models/PatientPackage.js";
import { Session } from "../models/Session.js";
import { WaitlistEntry } from "../models/WaitlistEntry.js";
import { getOrCreateAccount } from "./accountService.js";

const exportModels = [
  ["patients", Patient],
  ["appointments", Appointment],
  ["appointmentSeries", AppointmentSeries],
  ["waitlist", WaitlistEntry],
  ["sessions", Session],
  ["medicalRecords", MedicalRecord],
  ["anamneses", Anamnesis],
  ["clinicalDocuments", ClinicalDocument],
  ["patientAttachments", PatientAttachment, "+data"],
  ["patientContracts", PatientContract, "+signedFileData"],
  ["financialEntries", FinancialEntry],
  ["patientPackages", PatientPackage],
  ["communications", Communication],
  ["clinicalTemplates", ClinicalTemplate],
  ["anamnesisTemplates", AnamnesisTemplate],
];

function exportObject(document, excludedFields = []) {
  const object = document.toObject({
    depopulate: true,
    versionKey: false,
  });
  object.id = object._id.toString();
  delete object._id;
  delete object.ownerId;
  for (const field of excludedFields) {
    delete object[field];
  }
  return object;
}

export async function createAccountExport(ownerId) {
  const collections = {};
  const recordCounts = {};

  const results = await Promise.all(
    exportModels.map(async ([name, model, fields]) => {
      let query = model.find({ ownerId }).sort({ createdAt: 1 });
      if (fields) query = query.select(fields);
      const documents = await query;
      const excludedFields =
        name === "communications" ? ["notificationKey", "providerResponse"] : [];
      return [
        name,
        documents.map((document) => exportObject(document, excludedFields)),
      ];
    }),
  );

  for (const [name, records] of results) {
    collections[name] = records;
    recordCounts[name] = records.length;
  }

  const account = await getOrCreateAccount(ownerId);
  const accountData = exportObject(account);
  delete accountData.dataExports;
  delete accountData.legalAcceptances;

  const generatedAt = new Date();
  await Account.updateOne(
    { ownerId },
    {
      $push: {
        dataExports: {
          $each: [
            {
              requestedAt: generatedAt,
              format: "json",
              recordCounts,
            },
          ],
          $slice: -20,
        },
      },
    },
  );

  return {
    metadata: {
      format: "psymple-account-export",
      version: 1,
      generatedAt: generatedAt.toISOString(),
      notice:
        "Arquivo contém dados pessoais e dados de saúde. Armazene-o de forma segura.",
    },
    account: {
      ...accountData,
      legalAcceptances:
        account.legalAcceptances?.map((acceptance) =>
          acceptance.toObject({ versionKey: false }),
        ) || [],
    },
    ...collections,
  };
}
