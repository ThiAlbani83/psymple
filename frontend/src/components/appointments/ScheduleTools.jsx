import { useAuth } from "@clerk/react";
import { useCallback, useEffect, useState } from "react";
import {
  FaCalendarPlus,
  FaClock,
  FaListUl,
  FaPause,
  FaPlus,
  FaTrash,
} from "react-icons/fa6";
import { apiRequest } from "../../lib/api";

const frequencyLabels = {
  weekly: "Semanal",
  biweekly: "Quinzenal",
  monthly: "Mensal",
};

const weekdays = [
  [1, "Seg"],
  [2, "Ter"],
  [3, "Qua"],
  [4, "Qui"],
  [5, "Sex"],
  [6, "Sáb"],
  [0, "Dom"],
];

export default function ScheduleTools({
  patients,
  selectedDate,
  selectedTime,
  onChanged,
}) {
  const { getToken } = useAuth();
  const [activeTool, setActiveTool] = useState("series");
  const [patientId, setPatientId] = useState("");
  const [startDate, setStartDate] = useState(selectedDate);
  const [time, setTime] = useState(selectedTime);
  const [frequency, setFrequency] = useState("weekly");
  const [count, setCount] = useState(8);
  const [modality, setModality] = useState("Presencial");
  const [notes] = useState("");
  const [packageId, setPackageId] = useState("");
  const [packages, setPackages] = useState([]);
  const [feeAmount, setFeeAmount] = useState("");
  const [blockTitle, setBlockTitle] = useState("Horário indisponível");
  const [preferredDays, setPreferredDays] = useState([]);
  const [preferredPeriod, setPreferredPeriod] = useState("any");
  const [series, setSeries] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [suggestions, setSuggestions] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadManagement = useCallback(async () => {
    try {
      const [loadedSeries, loadedWaitlist] = await Promise.all([
        apiRequest("/schedule/series", getToken),
        apiRequest("/schedule/waitlist", getToken),
      ]);
      setSeries(loadedSeries);
      setWaitlist(loadedWaitlist);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, [getToken]);

  useEffect(() => {
    let isActive = true;
    Promise.all([
      apiRequest("/schedule/series", getToken),
      apiRequest("/schedule/waitlist", getToken),
    ])
      .then(([loadedSeries, loadedWaitlist]) => {
        if (!isActive) return;
        setSeries(loadedSeries);
        setWaitlist(loadedWaitlist);
      })
      .catch((requestError) => {
        if (isActive) setError(requestError.message);
      });
    return () => {
      isActive = false;
    };
  }, [getToken]);

  useEffect(() => {
    let isActive = true;
    if (!patientId) {
      return () => {
        isActive = false;
      };
    }
    apiRequest(
      `/finance/packages?patientId=${encodeURIComponent(patientId)}`,
      getToken,
    )
      .then((data) => {
        if (isActive) setPackages(data);
      })
      .catch((requestError) => {
        if (isActive) setError(requestError.message);
      });
    return () => {
      isActive = false;
    };
  }, [getToken, patientId]);

  const run = async (callback) => {
    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      await callback();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const createSeries = () =>
    run(async () => {
      const result = await apiRequest("/schedule/series", getToken, {
        method: "POST",
        body: JSON.stringify({
          patientId,
          startDate,
          time,
          frequency,
          count,
          modality,
          notes,
          packageId: packageId || null,
          feeAmount: packageId ? 0 : Number(feeAmount || 0),
        }),
      });
      setMessage(
        `${result.appointments.length} sessões recorrentes criadas sem conflitos.`,
      );
      await Promise.all([loadManagement(), onChanged()]);
      window.dispatchEvent(new Event("psych-alerts-refresh"));
    });

  const createBlock = () =>
    run(async () => {
      await apiRequest("/schedule/blocks", getToken, {
        method: "POST",
        body: JSON.stringify({
          date: startDate,
          time,
          title: blockTitle,
          notes,
        }),
      });
      setMessage("Horário bloqueado com sucesso.");
      await onChanged();
      window.dispatchEvent(new Event("psych-alerts-refresh"));
    });

  const toggleSeries = (item) =>
    run(async () => {
      const paused = !item.paused;
      const updated = await apiRequest(
        `/schedule/series/${item.id}`,
        getToken,
        {
          method: "PATCH",
          body: JSON.stringify({
            paused,
            pausedFrom: paused ? startDate : "",
            pausedUntil: "",
          }),
        },
      );
      setSeries((current) =>
        current.map((seriesItem) =>
          seriesItem.id === updated.id ? updated : seriesItem,
        ),
      );
      setMessage(
        paused
          ? "Série pausada a partir da data selecionada."
          : "Série reativada.",
      );
      await onChanged();
      window.dispatchEvent(new Event("psych-alerts-refresh"));
    });

  const addToWaitlist = () =>
    run(async () => {
      const entry = await apiRequest("/schedule/waitlist", getToken, {
        method: "POST",
        body: JSON.stringify({
          patientId,
          preferredDays,
          preferredPeriod,
          modality,
          notes,
        }),
      });
      setWaitlist((current) => [...current, entry]);
      setMessage("Paciente adicionado à lista de espera.");
      window.dispatchEvent(new Event("psych-alerts-refresh"));
    });

  const loadSuggestions = (entryId) =>
    run(async () => {
      const available = await apiRequest(
        `/schedule/availability/${entryId}?from=${startDate}`,
        getToken,
      );
      setSuggestions((current) => ({ ...current, [entryId]: available }));
    });

  const scheduleSuggestion = (entry, slot) =>
    run(async () => {
      await apiRequest(`/schedule/waitlist/${entry.id}/schedule`, getToken, {
        method: "POST",
        body: JSON.stringify(slot),
      });
      setMessage("Vaga preenchida pela lista de espera.");
      await Promise.all([loadManagement(), onChanged()]);
      window.dispatchEvent(new Event("psych-alerts-refresh"));
    });

  const removeWaitlistEntry = (entryId) =>
    run(async () => {
      await apiRequest(`/schedule/waitlist/${entryId}`, getToken, {
        method: "DELETE",
      });
      setWaitlist((current) => current.filter((entry) => entry.id !== entryId));
      window.dispatchEvent(new Event("psych-alerts-refresh"));
    });

  const patientName = (id) =>
    patients.find((patient) => patient.id === id)?.name || "Paciente";

  return (
    <section className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl bg-[#faf7fb] p-1">
          {[
            ["series", FaCalendarPlus, "Recorrência"],
            ["blocks", FaClock, "Bloqueio"],
            ["waitlist", FaListUl, "Lista de espera"],
          ].map(([id, Icon, label]) => (
            <button
              type="button"
              key={id}
              onClick={() => setActiveTool(id)}
              className={`flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold ${
                activeTool === id
                  ? "bg-white text-[#684d6c] shadow-sm"
                  : "text-[#958896]"
              }`}
            >
              <Icon aria-hidden="true" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {activeTool === "series" && (
        <div className="mt-5">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
            <label className="text-xs font-medium text-[#766579] xl:col-span-2">
              Paciente
              <select
                value={patientId}
                onChange={(event) => {
                  setPatientId(event.target.value);
                  setPackageId("");
                  setPackages([]);
                }}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] bg-white px-3 text-sm"
              >
                <option value="">Selecione</option>
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-[#766579]">
              Início
              <input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-3 text-sm"
              />
            </label>
            <label className="text-xs font-medium text-[#766579]">
              Horário
              <input
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-3 text-sm"
              />
            </label>
            <label className="text-xs font-medium text-[#766579]">
              Frequência
              <select
                value={frequency}
                onChange={(event) => setFrequency(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] bg-white px-2 text-sm"
              >
                <option value="weekly">Semanal</option>
                <option value="biweekly">Quinzenal</option>
                <option value="monthly">Mensal</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[#766579]">
              Sessões
              <input
                type="number"
                min="2"
                max="52"
                value={count}
                onChange={(event) => setCount(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-3 text-sm"
              />
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-end justify-end gap-2">
            <label className="text-xs font-medium text-[#766579]">
              Pacote
              <select
                value={packageId}
                onChange={(event) => setPackageId(event.target.value)}
                disabled={!patientId || packages.length === 0}
                className="mt-1.5 h-10 min-w-52 rounded-lg border border-[#eee7ef] bg-white px-3 text-sm disabled:bg-[#f5f2f5]"
              >
                <option value="">Sessão avulsa</option>
                {packages.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.sessionsTotal - item.sessionsUsed} restantes)
                  </option>
                ))}
              </select>
              {patientId && packages.length === 0 && (
                <span className="mt-1 block text-[10px] text-[#99899a]">
                  Sem pacote ativo
                </span>
              )}
            </label>
            <label className="text-xs font-medium text-[#766579]">
              Valor por sessão
              <input
                type="number"
                min="0"
                step="0.01"
                value={packageId ? "0" : feeAmount}
                disabled={Boolean(packageId)}
                onChange={(event) => setFeeAmount(event.target.value)}
                placeholder="R$ 0,00"
                className="mt-1.5 h-10 w-32 rounded-lg border border-[#eee7ef] px-3 text-sm disabled:bg-[#f5f2f5]"
              />
            </label>
            <select
              value={modality}
              onChange={(event) => setModality(event.target.value)}
              className="h-10 rounded-lg border border-[#eee7ef] bg-white px-3 text-sm"
            >
              <option>Presencial</option>
              <option>Online</option>
            </select>
            <button
              type="button"
              onClick={createSeries}
              disabled={!patientId || isSaving}
              className="h-10 rounded-lg bg-[#684d6c] px-4 text-xs font-semibold text-white disabled:opacity-50"
            >
              <FaPlus aria-hidden="true" className="mr-2 inline" />
              Criar série
            </button>
          </div>

          <div className="mt-5 space-y-2 border-t border-[#f3eef3] pt-4">
            {series.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#eee7ef] p-3"
              >
                <div>
                  <p className="text-xs font-semibold text-[#665866]">
                    {patientName(item.patientId)} · {item.time}
                  </p>
                  <p className="mt-1 text-[11px] text-[#a092a2]">
                    {frequencyLabels[item.frequency]} · {item.modality}
                    {item.paused ? " · Pausada" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSeries(item)}
                  disabled={isSaving}
                  className="flex h-8 items-center gap-2 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78]"
                >
                  <FaPause aria-hidden="true" />
                  {item.paused ? "Reativar" : "Pausar futuros"}
                </button>
              </div>
            ))}
            {series.length === 0 && (
              <p className="py-3 text-center text-xs text-[#958896]">
                Nenhuma série criada.
              </p>
            )}
          </div>
        </div>
      )}

      {activeTool === "blocks" && (
        <div className="mt-5 grid gap-3 md:grid-cols-[1fr_120px_1fr_auto]">
          <label className="text-xs font-medium text-[#766579]">
            Motivo
            <input
              value={blockTitle}
              onChange={(event) => setBlockTitle(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-3 text-sm"
            />
          </label>
          <label className="text-xs font-medium text-[#766579]">
            Data
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-3 text-sm"
            />
          </label>
          <label className="text-xs font-medium text-[#766579]">
            Horário
            <input
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-3 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={createBlock}
            disabled={isSaving}
            className="h-10 self-end rounded-lg bg-[#684d6c] px-4 text-xs font-semibold text-white"
          >
            Bloquear
          </button>
        </div>
      )}

      {activeTool === "waitlist" && (
        <div className="mt-5">
          <div className="grid gap-3 lg:grid-cols-[1fr_1fr_180px_auto]">
            <label className="text-xs font-medium text-[#766579]">
              Paciente
              <select
                value={patientId}
                onChange={(event) => {
                  setPatientId(event.target.value);
                  setPackageId("");
                  setPackages([]);
                }}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] bg-white px-3 text-sm"
              >
                <option value="">Selecione</option>
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.name}
                  </option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend className="text-xs font-medium text-[#766579]">
                Dias preferidos
              </legend>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {weekdays.map(([day, label]) => (
                  <button
                    type="button"
                    key={day}
                    onClick={() =>
                      setPreferredDays((current) =>
                        current.includes(day)
                          ? current.filter((value) => value !== day)
                          : [...current, day],
                      )
                    }
                    className={`h-10 rounded-lg border px-2 text-[11px] font-semibold ${
                      preferredDays.includes(day)
                        ? "border-[#8c628f] bg-[#f4eaf5] text-[#765b78]"
                        : "border-[#eee7ef] text-[#958896]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="text-xs font-medium text-[#766579]">
              Período
              <select
                value={preferredPeriod}
                onChange={(event) => setPreferredPeriod(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] bg-white px-2 text-sm"
              >
                <option value="any">Qualquer</option>
                <option value="morning">Manhã</option>
                <option value="afternoon">Tarde</option>
                <option value="evening">Noite</option>
              </select>
            </label>
            <button
              type="button"
              onClick={addToWaitlist}
              disabled={!patientId || isSaving}
              className="h-10 self-end rounded-lg bg-[#684d6c] px-4 text-xs font-semibold text-white disabled:opacity-50"
            >
              Adicionar
            </button>
          </div>

          <div className="mt-5 divide-y divide-[#f3eef3]">
            {waitlist
              .filter((entry) => entry.status !== "scheduled")
              .map((entry) => (
                <div key={entry.id} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#4a3c4c]">
                        {patientName(entry.patientId)}
                      </p>
                      <p className="mt-1 text-xs text-[#958896]">
                        {entry.preferredDays.length
                          ? entry.preferredDays
                              .map(
                                (day) =>
                                  weekdays.find(
                                    ([value]) => value === day,
                                  )?.[1],
                              )
                              .join(", ")
                          : "Qualquer dia"}
                        {" · "}
                        {entry.preferredPeriod === "any"
                          ? "qualquer período"
                          : entry.preferredPeriod}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => loadSuggestions(entry.id)}
                        className="h-9 rounded-lg border border-[#e6d9e8] px-3 text-xs font-semibold text-[#765b78]"
                      >
                        Ofertar vaga
                      </button>
                      <button
                        type="button"
                        onClick={() => removeWaitlistEntry(entry.id)}
                        aria-label={`Remover ${patientName(entry.patientId)}`}
                        className="flex size-9 items-center justify-center rounded-lg text-[#a38da5] hover:bg-[#f8f2f9]"
                      >
                        <FaTrash aria-hidden="true" className="text-xs" />
                      </button>
                    </div>
                  </div>
                  {suggestions[entry.id] && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {suggestions[entry.id].map((slot) => (
                        <button
                          type="button"
                          key={`${slot.date}-${slot.time}`}
                          onClick={() => scheduleSuggestion(entry, slot)}
                          className="rounded-lg bg-[#eef8f0] px-3 py-2 text-xs font-semibold text-[#52745a]"
                        >
                          {new Date(`${slot.date}T12:00:00`).toLocaleDateString(
                            "pt-BR",
                            {
                              day: "2-digit",
                              month: "short",
                            },
                          )}
                          {" · "}
                          {slot.time}
                        </button>
                      ))}
                      {suggestions[entry.id].length === 0 && (
                        <p className="text-xs text-[#958896]">
                          Nenhuma vaga nas próximas duas semanas.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            {waitlist.filter((entry) => entry.status !== "scheduled").length ===
              0 && (
              <p className="py-6 text-center text-xs text-[#958896]">
                Nenhum paciente aguardando.
              </p>
            )}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-[#9a574f]">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mt-4 text-sm text-[#63816a]">
          {message}
        </p>
      )}
    </section>
  );
}
