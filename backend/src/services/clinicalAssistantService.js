import { Appointment } from "../models/Appointment.js";
import { MedicalRecord } from "../models/MedicalRecord.js";
import { Session } from "../models/Session.js";

const stopWords = new Set([
  "a","ao","aos","as","com","como","da","das","de","do","dos","e","em","entre",
  "foi","para","por","que","se","sem","são","ser","sobre","um","uma","as","os",
  "na","nas","no","nos","paciente","sessão","durante","após","mais","menos","muito",
  "pelo","pela","seu","sua","seus","suas","não","também","hoje","relatou",
]);

function bullets(value) {
  return String(value || "")
    .split(/\n+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 5);
}

function sentenceHighlights(value, limit = 2) {
  return String(value || "")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((item) => item.trim())
    .filter((item) => item.length >= 20)
    .slice(0, limit);
}

function recurringThemes(sessions) {
  const counts = new Map();
  for (const session of sessions.slice(0, 8)) {
    const text = `${session.summary} ${session.observations}`;
    const words = text
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .match(/[\p{Letter}]{5,}/gu) || [];
    for (const word of words) {
      if (!stopWords.has(word)) counts.set(word, (counts.get(word) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((first, second) => second[1] - first[1])
    .slice(0, 5)
    .map(([word, count]) => `“${word}” apareceu em ${count} registros recentes.`);
}

export async function buildPreSessionSummary(ownerId, patientId) {
  const [record, sessions, appointments] = await Promise.all([
    MedicalRecord.findOne({ ownerId, patientId }),
    Session.find({ ownerId, patientId }).sort({ date: -1, time: -1 }).limit(8),
    Appointment.find({
      ownerId,
      patientId,
      status: "Agendado",
    }).sort({ date: 1, time: 1 }),
  ]);
  const latest = sessions[0] || null;
  const today = new Date().toISOString().slice(0, 10);
  const pendingGoals = (record?.therapeuticGoals || [])
    .filter((goal) => goal.status !== "Alcançado")
    .map((goal) => {
      const latestReview = goal.reviews?.at(-1);
      const nextReview = latestReview?.date || goal.targetDate;
      return {
        description: goal.description,
        indicator: goal.indicator,
        status: goal.status,
        latestValue: latestReview?.value ?? null,
        nextReview: nextReview || "",
        overdue: Boolean(nextReview && nextReview < today),
      };
    });

  return {
    generatedAt: new Date().toISOString(),
    method: "local",
    disclaimer:
      "Síntese assistida gerada apenas a partir dos registros disponíveis. Não substitui leitura, julgamento ou revisão do profissional.",
    lastSession: latest
      ? {
          id: latest.id,
          date: latest.date.toISOString().slice(0, 10),
          summary: bullets(latest.summary),
          interventions: bullets(latest.interventions),
          tasks: bullets(latest.plan),
          observations: sentenceHighlights(
            `${latest.observations}\n${latest.summary}`,
          ),
        }
      : null,
    recurringThemes: recurringThemes(sessions),
    pendingItems: [
      ...pendingGoals.map(
        (goal) =>
          `${goal.description}${goal.nextReview ? ` — revisão ${goal.overdue ? "atrasada desde" : "prevista para"} ${goal.nextReview}` : ""}`,
      ),
      ...((latest?.plan && bullets(latest.plan)) || []).map(
        (task) => `Retomar tarefa: ${task}`,
      ),
    ].slice(0, 8),
    importantObservations: [
      ...sentenceHighlights(record?.evolution, 2),
      ...pendingGoals
        .filter((goal) => goal.overdue)
        .map((goal) => `Revisão de objetivo pendente: ${goal.description}.`),
    ].slice(0, 5),
    goals: pendingGoals,
    nextAppointment: appointments[0]
      ? {
          date: appointments[0].date,
          time: appointments[0].time,
          modality: appointments[0].modality,
        }
      : null,
  };
}

export async function buildEvolutionDraft(ownerId, patientId) {
  const [record, latest] = await Promise.all([
    MedicalRecord.findOne({ ownerId, patientId }),
    Session.findOne({ ownerId, patientId }).sort({ date: -1, time: -1 }),
  ]);
  if (!latest) {
    return null;
  }

  const parts = [
    `Sessão de ${latest.date.toLocaleDateString("pt-BR")}: ${
      latest.summary || "sem síntese registrada"
    }.`,
    latest.interventions && `Intervenções registradas: ${latest.interventions}`,
    latest.observations && `Observações clínicas: ${latest.observations}`,
    latest.plan && `Encaminhamentos e tarefas: ${latest.plan}`,
  ].filter(Boolean);

  return {
    draft: [record?.evolution?.trim(), parts.join("\n\n")]
      .filter(Boolean)
      .join("\n\n"),
    sourceSessionId: latest.id,
    sourceSessionDate: latest.date.toISOString().slice(0, 10),
    note: "Rascunho gerado localmente a partir da última sessão. Revise antes de salvar.",
  };
}
