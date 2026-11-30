import { ClinicalTemplate } from "../models/ClinicalTemplate.js";

const presets = [
  {
    name: "Sessão TCC",
    approach: "TCC",
    summary:
      "Tema principal e situação ativadora:\nPensamentos automáticos:\nEmoções e intensidade:\nComportamentos e consequências:",
    interventions:
      "Técnicas cognitivas utilizadas:\nReestruturação ou exame de evidências:\nExercício realizado durante a sessão:",
    observations:
      "Adesão às tarefas anteriores:\nMudanças percebidas:\nAspectos que demandam atenção:",
    plan:
      "Tarefa entre sessões:\nMeta para a próxima sessão:\nRegistro ou escala a acompanhar:",
  },
  {
    name: "Sessão psicanalítica",
    approach: "Psicanálise",
    summary:
      "Associações e temas centrais:\nMaterial trazido pelo paciente:\nRelações entre o discurso atual e a história clínica:",
    interventions:
      "Intervenções e pontuações:\nMovimentos transferenciais ou contratransferenciais relevantes:",
    observations:
      "Repetições, lapsos, afetos e resistências observadas:\nMudanças no enquadre ou posicionamento:",
    plan:
      "Pontos a sustentar na continuidade do trabalho:\nHipóteses provisórias para aprofundamento:",
  },
  {
    name: "Sessão humanista",
    approach: "Humanista",
    summary:
      "Experiência trazida pela pessoa:\nNecessidade ou demanda emergente:\nSentido atribuído à experiência:",
    interventions:
      "Recursos de acolhimento e clarificação:\nFacilitação da consciência e da expressão:",
    observations:
      "Recursos pessoais percebidos:\nCongruência, emoções e movimentos de atualização:",
    plan:
      "Direções escolhidas pela pessoa:\nAspectos a retomar na próxima sessão:",
  },
  {
    name: "Acompanhamento infantil",
    approach: "Infantil",
    summary:
      "Relato da criança/adolescente e do responsável:\nInterações e temas da sessão:\nBrincadeiras, desenhos ou atividades:",
    interventions:
      "Atividades realizadas:\nMediações terapêuticas:\nOrientações aos responsáveis:",
    observations:
      "Humor, vínculo e comportamento observados:\nMudanças em casa e na escola:",
    plan:
      "Próxima atividade ou objetivo:\nOrientações combinadas com a família:",
  },
  {
    name: "Primeira consulta",
    approach: "Primeira consulta",
    summary:
      "Motivo da busca:\nQueixas atuais:\nHistória e contexto relevante:",
    interventions:
      "Acolhimento e esclarecimentos sobre o processo:\nDefinição inicial de objetivos:",
    observations:
      "Expectativas:\nRede de apoio:\nRiscos ou cuidados prioritários:",
    plan:
      "Frequência proposta:\nAcordos iniciais:\nEncaminhamentos ou informações pendentes:",
  },
  {
    name: "Avaliação de alta",
    approach: "Avaliação de alta",
    summary:
      "Objetivos iniciais:\nMudanças alcançadas:\nDemandas remanescentes:",
    interventions:
      "Recursos consolidados ao longo do tratamento:\nRevisão das estratégias de enfrentamento:",
    observations:
      "Indicadores de autonomia:\nRiscos e sinais de alerta:\nPercepção do paciente sobre o encerramento:",
    plan:
      "Acordos de encerramento:\nPlano de manutenção:\nOrientação para retorno ou acompanhamento:",
  },
];

export async function ensureClinicalPresets(ownerId) {
  await ClinicalTemplate.bulkWrite(
    presets.map((preset) => ({
      updateOne: {
        filter: { ownerId, name: preset.name },
        update: {
          $setOnInsert: {
            ownerId,
            ...preset,
            fields: [
              { key: "summary", label: "Resumo da sessão", content: preset.summary, order: 0 },
              { key: "interventions", label: "Intervenções realizadas", content: preset.interventions, order: 1 },
              { key: "observations", label: "Observações clínicas", content: preset.observations, order: 2 },
              { key: "plan", label: "Próximos passos", content: preset.plan, order: 3 },
            ],
            isPreset: true,
          },
        },
        upsert: true,
      },
    })),
    { ordered: false },
  );
}
