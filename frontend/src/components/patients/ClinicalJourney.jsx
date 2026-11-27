import { useAuth } from "@clerk/react";
import { useCallback, useEffect, useState } from "react";
import {
  FaArrowRight,
  FaBullseye,
  FaCalendarCheck,
  FaCheck,
  FaChartLine,
  FaFlag,
  FaPlus,
  FaTrash,
  FaTriangleExclamation,
} from "react-icons/fa6";
import { apiRequest } from "../../lib/api";
import PreSessionSummary from "./PreSessionSummary";

const todayValue = () => {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const eventStyles = {
  session: {
    icon: FaCheck,
    color: "bg-[#edf5ef] text-[#63816a]",
    label: "Sessão",
  },
  upcoming: {
    icon: FaCalendarCheck,
    color: "bg-[#edf2fa] text-[#6b7f9f]",
    label: "Agenda",
  },
  falta: {
    icon: FaTriangleExclamation,
    color: "bg-[#fbf0e4] text-[#9a744d]",
    label: "Falta",
  },
  cancelado: {
    icon: FaTriangleExclamation,
    color: "bg-[#f2eff2] text-[#837383]",
    label: "Cancelamento",
  },
  evolution: {
    icon: FaBullseye,
    color: "bg-[#f4eaf5] text-[#86598a]",
    label: "Evolução",
  },
  milestone: {
    icon: FaFlag,
    color: "bg-[#fff4dd] text-[#a47c35]",
    label: "Marco",
  },
  "goal-review": {
    icon: FaChartLine,
    color: "bg-[#eaf2f8] text-[#557b98]",
    label: "Revisão de meta",
  },
};

function formatDate(date, includeYear = true) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    ...(includeYear ? { year: "numeric" } : {}),
  });
}

function GoalEditor({ goals, onChange }) {
  const updateGoal = (index, field, value) => {
    onChange(
      goals.map((goal, goalIndex) =>
        goalIndex === index ? { ...goal, [field]: value } : goal,
      ),
    );
  };

  return (
    <section className="rounded-2xl border border-[#eee7ef] bg-[#fcfafc] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#453748]">
            Objetivos terapêuticos
          </h3>
          <p className="mt-1 text-xs text-[#958896]">
            Acompanhe metas acordadas durante o tratamento.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...goals,
              {
                description: "",
                indicator: "",
                baseline: "",
                targetValue: "",
                unit: "/10",
                reviewEveryDays: 30,
                status: "Não iniciado",
                targetDate: "",
                reviews: [],
              },
            ])
          }
          className="flex h-9 items-center gap-2 rounded-lg border border-[#e6d9e8] bg-white px-3 text-xs font-semibold text-[#765b78]"
        >
          <FaPlus aria-hidden="true" />
          Objetivo
        </button>
      </div>

      <div className="mt-4 space-y-3">
        {goals.length === 0 && (
          <p className="rounded-xl border border-dashed border-[#e6d9e8] px-4 py-5 text-center text-xs text-[#958896]">
            Nenhum objetivo definido.
          </p>
        )}
        {goals.map((goal, index) => (
          <div
            key={`${index}-${goal.targetDate}`}
            className="rounded-xl border border-[#eee7ef] bg-white p-3"
          >
            <div className="grid items-end gap-3 md:grid-cols-[minmax(0,1fr)_150px_145px_36px]">
              <label className="text-xs font-medium text-[#766579]">
                Objetivo
                <input
                  value={goal.description}
                  onChange={(event) =>
                    updateGoal(index, "description", event.target.value)
                  }
                  placeholder="Descreva o resultado desejado"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-3 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8]"
                />
              </label>
              <label className="text-xs font-medium text-[#766579]">
                Situação
                <select
                  value={goal.status}
                  onChange={(event) =>
                    updateGoal(index, "status", event.target.value)
                  }
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] bg-white px-2 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8]"
                >
                  <option>Não iniciado</option>
                  <option>Em andamento</option>
                  <option>Alcançado</option>
                  <option>Pausado</option>
                </select>
              </label>
              <label className="text-xs font-medium text-[#766579]">
                Revisão prevista
                <input
                  type="date"
                  value={goal.targetDate}
                  onChange={(event) =>
                    updateGoal(index, "targetDate", event.target.value)
                  }
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-2 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8]"
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  onChange(goals.filter((_, goalIndex) => goalIndex !== index))
                }
                aria-label={`Remover objetivo ${index + 1}`}
                className="flex size-9 items-center justify-center rounded-lg text-[#a38da5] hover:bg-[#f8f2f9]"
              >
                <FaTrash aria-hidden="true" className="text-xs" />
              </button>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_90px_90px_90px_120px]">
              <label className="text-xs font-medium text-[#766579]">
                Indicador mensurável
                <input
                  value={goal.indicator || ""}
                  onChange={(event) =>
                    updateGoal(index, "indicator", event.target.value)
                  }
                  placeholder="Ex.: noites com sono superior a 6h"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-3 text-sm outline-none"
                />
              </label>
              <label className="text-xs font-medium text-[#766579]">
                Base
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  value={goal.baseline ?? ""}
                  onChange={(event) =>
                    updateGoal(index, "baseline", event.target.value)
                  }
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-2 text-sm outline-none"
                />
              </label>
              <label className="text-xs font-medium text-[#766579]">
                Meta
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  value={goal.targetValue ?? ""}
                  onChange={(event) =>
                    updateGoal(index, "targetValue", event.target.value)
                  }
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-2 text-sm outline-none"
                />
              </label>
              <label className="text-xs font-medium text-[#766579]">
                Unidade
                <input
                  value={goal.unit || ""}
                  onChange={(event) => updateGoal(index, "unit", event.target.value)}
                  placeholder="/10"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-2 text-sm outline-none"
                />
              </label>
              <label className="text-xs font-medium text-[#766579]">
                Rever a cada
                <select
                  value={goal.reviewEveryDays || 30}
                  onChange={(event) =>
                    updateGoal(index, "reviewEveryDays", Number(event.target.value))
                  }
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] bg-white px-2 text-sm"
                >
                  <option value="7">7 dias</option>
                  <option value="14">14 dias</option>
                  <option value="30">30 dias</option>
                  <option value="60">60 dias</option>
                  <option value="90">90 dias</option>
                </select>
              </label>
            </div>
            <div className="mt-3 border-t border-[#f3eef3] pt-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-[#766579]">
                  Avaliações periódicas
                </p>
                <button
                  type="button"
                  onClick={() =>
                    updateGoal(index, "reviews", [
                      ...(goal.reviews || []),
                      { date: todayValue(), value: "", note: "" },
                    ])
                  }
                  className="text-xs font-semibold text-[#765b78]"
                >
                  + Nova avaliação
                </button>
              </div>
              {(goal.reviews || []).map((review, reviewIndex) => (
                <div
                  key={`${review.date}-${reviewIndex}`}
                  className="mt-2 grid items-end gap-2 sm:grid-cols-[135px_90px_minmax(0,1fr)_32px]"
                >
                  <input
                    type="date"
                    value={review.date}
                    onChange={(event) =>
                      updateGoal(
                        index,
                        "reviews",
                        goal.reviews.map((item, itemIndex) =>
                          itemIndex === reviewIndex
                            ? { ...item, date: event.target.value }
                            : item,
                        ),
                      )
                    }
                    className="h-9 rounded-lg border border-[#eee7ef] px-2 text-xs"
                  />
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step="0.1"
                    value={review.value}
                    onChange={(event) =>
                      updateGoal(
                        index,
                        "reviews",
                        goal.reviews.map((item, itemIndex) =>
                          itemIndex === reviewIndex
                            ? { ...item, value: event.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder="Valor"
                    className="h-9 rounded-lg border border-[#eee7ef] px-2 text-xs"
                  />
                  <input
                    value={review.note}
                    onChange={(event) =>
                      updateGoal(
                        index,
                        "reviews",
                        goal.reviews.map((item, itemIndex) =>
                          itemIndex === reviewIndex
                            ? { ...item, note: event.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder="Observação da revisão"
                    className="h-9 rounded-lg border border-[#eee7ef] px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateGoal(
                        index,
                        "reviews",
                        goal.reviews.filter(
                          (_, itemIndex) => itemIndex !== reviewIndex,
                        ),
                      )
                    }
                    aria-label="Remover avaliação"
                    className="flex size-8 items-center justify-center text-[#a38da5]"
                  >
                    <FaTrash aria-hidden="true" className="text-[10px]" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function MilestoneEditor({ milestones, onChange }) {
  const updateMilestone = (index, field, value) => {
    onChange(
      milestones.map((milestone, milestoneIndex) =>
        milestoneIndex === index
          ? { ...milestone, [field]: value }
          : milestone,
      ),
    );
  };

  return (
    <section className="rounded-2xl border border-[#eee7ef] bg-[#fcfafc] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#453748]">
            Marcos do tratamento
          </h3>
          <p className="mt-1 text-xs text-[#958896]">
            Registre conquistas, mudanças relevantes e encerramentos de etapa.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...milestones,
              { title: "", description: "", date: todayValue() },
            ])
          }
          className="flex h-9 items-center gap-2 rounded-lg border border-[#e6d9e8] bg-white px-3 text-xs font-semibold text-[#765b78]"
        >
          <FaPlus aria-hidden="true" />
          Marco
        </button>
      </div>

      <div className="mt-4 space-y-3">
        {milestones.length === 0 && (
          <p className="rounded-xl border border-dashed border-[#e6d9e8] px-4 py-5 text-center text-xs text-[#958896]">
            Nenhum marco registrado.
          </p>
        )}
        {milestones.map((milestone, index) => (
          <div
            key={`${index}-${milestone.date}`}
            className="grid items-end gap-3 rounded-xl border border-[#eee7ef] bg-white p-3 md:grid-cols-[minmax(160px,0.7fr)_minmax(220px,1.3fr)_145px_36px]"
          >
            <label className="text-xs font-medium text-[#766579]">
              Marco
              <input
                value={milestone.title}
                onChange={(event) =>
                  updateMilestone(index, "title", event.target.value)
                }
                placeholder="Ex.: retomou rotina de sono"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-3 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8]"
              />
            </label>
            <label className="text-xs font-medium text-[#766579]">
              Contexto
              <input
                value={milestone.description}
                onChange={(event) =>
                  updateMilestone(index, "description", event.target.value)
                }
                placeholder="O que mudou e por que é relevante"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-3 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8]"
              />
            </label>
            <label className="text-xs font-medium text-[#766579]">
              Data
              <input
                type="date"
                value={milestone.date}
                onChange={(event) =>
                  updateMilestone(index, "date", event.target.value)
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-2 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8]"
              />
            </label>
            <button
              type="button"
              onClick={() =>
                onChange(
                  milestones.filter(
                    (_, milestoneIndex) => milestoneIndex !== index,
                  ),
                )
              }
              aria-label={`Remover marco ${index + 1}`}
              className="flex size-9 items-center justify-center rounded-lg text-[#a38da5] hover:bg-[#f8f2f9]"
            >
              <FaTrash aria-hidden="true" className="text-xs" />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function ClinicalJourney({ patientId }) {
  const { getToken } = useAuth();
  const [timeline, setTimeline] = useState(null);
  const [draftGoals, setDraftGoals] = useState([]);
  const [draftMilestones, setDraftMilestones] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchTimeline = useCallback(
    () => apiRequest(`/patients/${patientId}/timeline`, getToken),
    [getToken, patientId],
  );

  const loadTimeline = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const data = await fetchTimeline();
      setTimeline(data);
      setDraftGoals(data.therapeuticGoals);
      setDraftMilestones(data.milestones);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  }, [fetchTimeline]);

  useEffect(() => {
    let isActive = true;

    fetchTimeline()
      .then((data) => {
        if (isActive) {
          setTimeline(data);
          setDraftGoals(data.therapeuticGoals);
          setDraftMilestones(data.milestones);
          setError("");
        }
      })
      .catch((requestError) => {
        if (isActive) {
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [fetchTimeline]);

  const saveJourney = async () => {
    if (
      draftGoals.some((goal) => !goal.description.trim()) ||
      draftGoals.some((goal) =>
        (goal.reviews || []).some(
          (review) =>
            !review.date ||
            review.value === "" ||
            Number.isNaN(Number(review.value)) ||
            Number(review.value) < 0 ||
            Number(review.value) > 10,
        ),
      ) ||
      draftMilestones.some(
        (milestone) => !milestone.title.trim() || !milestone.date,
      )
    ) {
      setError("Preencha a descrição dos objetivos e o título e a data dos marcos.");
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      await apiRequest(`/patients/${patientId}/medical-record`, getToken, {
        method: "PUT",
        body: JSON.stringify({
          therapeuticGoals: draftGoals,
          milestones: draftMilestones,
        }),
      });
      setIsEditing(false);
      await loadTimeline();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 text-sm text-[#958896]">
        Preparando a jornada clínica...
      </div>
    );
  }

  if (!timeline) {
    return (
      <div className="p-6">
        <p role="alert" className="text-sm text-[#9a574f]">
          {error || "Não foi possível carregar a jornada clínica."}
        </p>
        <button
          type="button"
          onClick={loadTimeline}
          className="mt-4 rounded-lg bg-[#684d6c] px-4 py-2 text-sm font-semibold text-white"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-6">
      <PreSessionSummary patientId={patientId} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#453748]">
            Jornada clínica
          </h2>
          <p className="mt-1 max-w-xl text-xs leading-5 text-[#958896]">
            Uma visão cronológica para preparar a próxima sessão sem reler todo o
            histórico.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (isEditing) {
              setDraftGoals(timeline.therapeuticGoals);
              setDraftMilestones(timeline.milestones);
              setError("");
            }
            setIsEditing((current) => !current);
          }}
          className="h-9 rounded-lg border border-[#e6d9e8] px-3 text-xs font-semibold text-[#765b78]"
        >
          {isEditing ? "Cancelar edição" : "Gerenciar metas"}
        </button>
      </div>

      {timeline.chiefComplaint && (
        <section className="mt-5 rounded-2xl bg-[#f7f1f8] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8c628f]">
            Motivo do acompanhamento
          </p>
          <p className="mt-2 text-sm leading-6 text-[#59475c]">
            {timeline.chiefComplaint}
          </p>
        </section>
      )}

      {isEditing ? (
        <div className="mt-5 space-y-4">
          <GoalEditor goals={draftGoals} onChange={setDraftGoals} />
          <MilestoneEditor
            milestones={draftMilestones}
            onChange={setDraftMilestones}
          />
          {error && (
            <p role="alert" className="text-sm text-[#9a574f]">
              {error}
            </p>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={saveJourney}
              disabled={isSaving}
              className="h-10 rounded-xl bg-[#684d6c] px-5 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60"
            >
              {isSaving ? "Salvando..." : "Salvar jornada"}
            </button>
          </div>
        </div>
      ) : (
        <>
          <section className="mt-5 grid gap-3 sm:grid-cols-2">
            {timeline.therapeuticGoals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#e6d9e8] p-4 sm:col-span-2">
                <p className="text-sm font-medium text-[#665866]">
                  Defina os objetivos terapêuticos
                </p>
                <p className="mt-1 text-xs text-[#958896]">
                  Metas dão contexto às sessões e ajudam a acompanhar o progresso.
                </p>
              </div>
            ) : (
              timeline.therapeuticGoals.map((goal, index) => (
                <article
                  key={`${goal.description}-${index}`}
                  className="rounded-2xl border border-[#eee7ef] bg-[#fcfafc] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#f0e6f2] text-[#86598a]">
                      <FaBullseye aria-hidden="true" className="text-xs" />
                    </span>
                    <span
                      className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
                        goal.status === "Alcançado"
                          ? "bg-[#edf5ef] text-[#63816a]"
                          : goal.status === "Pausado"
                            ? "bg-[#f2eff2] text-[#837383]"
                            : "bg-[#edf2fa] text-[#6b7f9f]"
                      }`}
                    >
                      {goal.status}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-medium leading-5 text-[#59475c]">
                    {goal.description}
                  </p>
                  {goal.indicator && (
                    <div className="mt-3 rounded-xl bg-white p-3">
                      <p className="text-[11px] font-semibold text-[#958896]">
                        {goal.indicator}
                      </p>
                      <div className="mt-2 flex items-end justify-between gap-3">
                        <div>
                          <p className="text-lg font-semibold text-[#453748]">
                            {goal.reviews?.length
                              ? goal.reviews[goal.reviews.length - 1].value
                              : (goal.baseline ?? "—")}{" "}
                            <span className="text-xs font-medium text-[#958896]">
                              {goal.unit}
                            </span>
                          </p>
                          <p className="text-[10px] text-[#a092a2]">
                            {goal.reviews?.length
                              ? "Última avaliação"
                              : "Linha de base"}
                          </p>
                        </div>
                        {goal.targetValue != null && (
                          <p className="text-right text-xs text-[#665866]">
                            Meta
                            <br />
                            <span className="font-semibold">
                              {goal.targetValue} {goal.unit}
                            </span>
                          </p>
                        )}
                      </div>
                      {!!goal.reviews?.length && (
                        <div className="mt-3 flex h-12 items-end gap-1.5">
                          {goal.reviews.slice(-8).map((review, reviewIndex) => (
                            <div
                              key={`${review.date}-${reviewIndex}`}
                              className="flex flex-1 items-end rounded-t bg-[#f3eef3]"
                              title={`${formatDate(review.date)}: ${review.value} ${goal.unit}`}
                            >
                              <span
                                className="w-full rounded-t bg-[#9e78a2]"
                                style={{
                                  height: `${Math.max(8, (review.value / 10) * 100)}%`,
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {goal.targetDate && (
                    <p className="mt-2 text-xs text-[#958896]">
                      Próxima revisão em {formatDate(goal.targetDate)}
                    </p>
                  )}
                </article>
              ))
            )}
          </section>

          {timeline.treatmentPlan && (
            <section className="mt-5 rounded-2xl border border-[#eee7ef] p-4">
              <p className="flex items-center gap-2 text-xs font-semibold text-[#765b78]">
                <FaArrowRight aria-hidden="true" />
                Plano atual e próximos passos
              </p>
              <p className="mt-2 text-sm leading-6 text-[#665866]">
                {timeline.treatmentPlan}
              </p>
            </section>
          )}

          <section className="mt-7">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[#453748]">
                Linha do tempo
              </h3>
              <span className="text-xs text-[#958896]">
                {timeline.events.length} registro
                {timeline.events.length === 1 ? "" : "s"}
              </span>
            </div>

            {timeline.events.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-[#e6d9e8] px-4 py-8 text-center text-sm text-[#958896]">
                A jornada será construída conforme sessões, faltas e marcos forem
                registrados.
              </p>
            ) : (
              <div className="mt-5">
                {timeline.events.map((event, index) => {
                  const style = eventStyles[event.type] || eventStyles.session;
                  const Icon = style.icon;
                  return (
                    <article
                      key={event.id}
                      className="relative grid grid-cols-[42px_minmax(0,1fr)] gap-3 pb-6 last:pb-0 sm:grid-cols-[90px_42px_minmax(0,1fr)]"
                    >
                      <div className="hidden pt-1 text-right sm:block">
                        <p className="text-xs font-semibold text-[#665866]">
                          {formatDate(event.date, false)}
                        </p>
                        {event.time && (
                          <p className="mt-1 text-[11px] text-[#a092a2]">
                            {event.time}
                          </p>
                        )}
                      </div>
                      <div className="relative flex justify-center">
                        {index < timeline.events.length - 1 && (
                          <span className="absolute bottom-[-24px] top-9 w-px bg-[#e9e0ea]" />
                        )}
                        <span
                          className={`relative z-10 flex size-9 items-center justify-center rounded-full ${style.color}`}
                        >
                          <Icon aria-hidden="true" className="text-xs" />
                        </span>
                      </div>
                      <div className="rounded-2xl border border-[#eee7ef] bg-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[#4a3c4c]">
                              {event.title}
                            </p>
                            <p className="mt-1 text-[11px] text-[#a092a2] sm:hidden">
                              {formatDate(event.date)}
                              {event.time ? ` · ${event.time}` : ""}
                            </p>
                          </div>
                          <span className="rounded-full bg-[#f7f3f7] px-2 py-1 text-[10px] font-semibold text-[#837383]">
                            {style.label}
                          </span>
                        </div>
                        {event.modality && (
                          <p className="mt-2 text-xs text-[#958896]">
                            {event.modality}
                          </p>
                        )}
                        {event.summary && (
                          <p className="mt-3 text-sm leading-6 text-[#665866]">
                            {event.summary}
                          </p>
                        )}
                        {event.goalValue != null && (
                          <div className="mt-3 rounded-xl bg-[#eef5f9] p-3">
                            <p className="text-[11px] font-semibold text-[#557b98]">
                              {event.goalIndicator || "Indicador"}
                            </p>
                            <p className="mt-1 text-lg font-semibold text-[#45677e]">
                              {event.goalValue}{" "}
                              <span className="text-xs font-medium">
                                {event.goalUnit}
                              </span>
                            </p>
                          </div>
                        )}
                        {event.interventions && (
                          <div className="mt-3">
                            <p className="text-[11px] font-semibold text-[#958896]">
                              Intervenções
                            </p>
                            <p className="mt-1 text-sm leading-6 text-[#665866]">
                              {event.interventions}
                            </p>
                          </div>
                        )}
                        {event.observations && (
                          <div className="mt-3">
                            <p className="text-[11px] font-semibold text-[#958896]">
                              Observações
                            </p>
                            <p className="mt-1 text-sm leading-6 text-[#665866]">
                              {event.observations}
                            </p>
                          </div>
                        )}
                        {event.nextSteps && (
                          <div className="mt-3 rounded-xl bg-[#faf7fb] p-3">
                            <p className="text-[11px] font-semibold text-[#8c628f]">
                              Próximos passos
                            </p>
                            <p className="mt-1 text-sm leading-6 text-[#665866]">
                              {event.nextSteps}
                            </p>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
