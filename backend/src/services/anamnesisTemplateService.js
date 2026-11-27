import { AnamnesisTemplate } from "../models/AnamnesisTemplate.js";

const presets = [
  {
    name: "Anamnese psicológica adulta",
    audience: "Adulto",
    description: "Avaliação inicial abrangente para acompanhamento de adultos.",
    sections: [
      ["Demanda atual", "Qual é o motivo da busca por acompanhamento? Quando começou e o que mudou?"],
      ["História da dificuldade", "Como a dificuldade se desenvolveu, quais fatores agravam ou aliviam?"],
      ["História de saúde", "Condições clínicas, medicações, internações, sono, alimentação e acompanhamento médico."],
      ["História familiar", "Composição familiar, vínculos importantes e histórico familiar relevante."],
      ["História escolar e profissional", "Trajetória educacional, ocupacional e dificuldades atuais."],
      ["Relações e rede de apoio", "Relacionamentos, suporte social, vínculos afetivos e comunitários."],
      ["Hábitos e contexto de vida", "Rotina, lazer, uso de substâncias e situações de estresse."],
      ["Risco e proteção", "Ideação de auto/heteroagressão, riscos atuais e fatores de proteção."],
      ["Objetivos e expectativas", "O que o paciente espera do processo e quais mudanças prioriza?"],
    ],
  },
  {
    name: "Anamnese breve de primeira consulta",
    audience: "Adulto",
    description: "Roteiro objetivo para acolhimento inicial.",
    sections: [
      ["Queixa principal", "O que trouxe o paciente neste momento?"],
      ["Início e intensidade", "Quando começou, frequência, intensidade e impacto no cotidiano?"],
      ["Contexto atual", "O que está acontecendo na vida pessoal, familiar e profissional?"],
      ["Saúde e segurança", "Saúde, medicações, histórico clínico e riscos imediatos."],
      ["Expectativas", "O que seria diferente ao final do acompanhamento?"],
      ["Próximos passos", "Encaminhamentos, informações pendentes e acordo inicial."],
    ],
  },
  {
    name: "Anamnese infantil e familiar",
    audience: "Criança",
    description: "História do desenvolvimento e contexto familiar, escolar e social.",
    sections: [
      ["Motivo do encaminhamento", "Quem indicou o acompanhamento e quais comportamentos preocupam?"],
      ["Gestação e nascimento", "Gestação, parto, prematuridade e intercorrências."],
      ["Desenvolvimento", "Marcos motores, linguagem, socialização e autonomia."],
      ["Rotina e cuidado", "Sono, alimentação, higiene, limites e cuidadores."],
      ["Escola e aprendizagem", "Adaptação, desempenho, relações com colegas e professores."],
      ["Comportamento e emoções", "Repertório emocional, brincadeiras, crises e situações difíceis."],
      ["Família", "Composição, dinâmica, mudanças, perdas e histórico relevante."],
      ["Saúde", "Doenças, medicações, especialistas e necessidades especiais."],
      ["Forças e interesses", "Habilidades, preferências, recursos e relações de confiança."],
      ["Riscos e proteção", "Riscos observados, segurança e fatores de proteção."],
    ],
  },
  {
    name: "Anamnese de casal e família",
    audience: "Família",
    description: "Mapa inicial de demandas relacionais e funcionamento familiar.",
    sections: [
      ["Demanda compartilhada", "Como cada membro descreve o problema e o motivo da procura?"],
      ["História do vínculo", "Etapas, mudanças, conflitos e acordos importantes."],
      ["Comunicação", "Como os membros conversam, discordam e resolvem conflitos?"],
      ["Regras e papéis", "Distribuição de responsabilidades, decisões, limites e cuidados."],
      ["História familiar", "Fatores intergeracionais, perdas, rupturas e padrões recorrentes."],
      ["Rede e contexto", "Família extensa, trabalho, escola, religião e apoio disponível."],
      ["Recursos", "Momentos de colaboração, afeto, resiliência e objetivos comuns."],
      ["Objetivos do atendimento", "Que mudanças cada participante deseja observar?"],
    ],
  },
].map((preset) => ({
  ...preset,
  sections: preset.sections.map(([title, prompt]) => ({ title, prompt })),
}));

export async function ensureAnamnesisPresets(ownerId) {
  await AnamnesisTemplate.bulkWrite(
    presets.map((preset) => ({
      updateOne: {
        filter: { ownerId, name: preset.name },
        update: { $setOnInsert: { ownerId, ...preset, isPreset: true } },
        upsert: true,
      },
    })),
    { ordered: false },
  );
}
