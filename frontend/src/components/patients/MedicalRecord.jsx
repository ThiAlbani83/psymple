import { useAuth } from "@clerk/react";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";

const emptyRecord = {
  chiefComplaint: "",
  evolution: "",
  treatmentPlan: "",
};

export default function MedicalRecord({ patientId }) {
  const { getToken } = useAuth();
  const [record, setRecord] = useState(emptyRecord);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedAt, setSavedAt] = useState(null);
  const [isDrafting, setIsDrafting] = useState(false);
  const [draftNotice, setDraftNotice] = useState("");

  const fetchRecord = useCallback(
    () => apiRequest(`/patients/${patientId}/medical-record`, getToken),
    [getToken, patientId],
  );

  useEffect(() => {
    let isActive = true;

    fetchRecord()
      .then((data) => {
        if (isActive) {
          setRecord({ ...emptyRecord, ...data });
          setSavedAt(data.updatedAt || null);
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
  }, [fetchRecord]);

  const saveRecord = async () => {
    setIsSaving(true);
    setError("");

    try {
      const saved = await apiRequest(
        `/patients/${patientId}/medical-record`,
        getToken,
        {
          method: "PUT",
          body: JSON.stringify(record),
        },
      );
      setRecord({ ...emptyRecord, ...saved });
      setSavedAt(saved.updatedAt);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const fields = [
    {
      key: "chiefComplaint",
      label: "Queixa principal e motivo do acompanhamento",
      rows: 4,
    },
    {
      key: "evolution",
      label: "Evolução e intervenções",
      rows: 5,
    },
    {
      key: "treatmentPlan",
      label: "Plano terapêutico e próximos passos",
      rows: 4,
    },
  ];

  const generateDraft = async () => {
    if (
      record.evolution.trim() &&
      !window.confirm(
        "Substituir temporariamente o campo de evolução pelo rascunho? Ele só será salvo se você revisar e clicar em Salvar prontuário.",
      )
    ) {
      return;
    }
    setIsDrafting(true);
    setError("");
    setDraftNotice("");
    try {
      const draft = await apiRequest(
        `/patients/${patientId}/clinical-assistant/evolution-draft`,
        getToken,
        { method: "POST" },
      );
      setRecord((current) => ({
        ...current,
        evolution: draft.draft,
      }));
      setDraftNotice(draft.note);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsDrafting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 text-sm text-[#958896]">Carregando prontuário...</div>
    );
  }

  return (
    <div className="p-5 sm:p-6">
      <h2 className="text-base font-semibold text-[#453748]">
        Registro clínico
      </h2>
      <p className="mt-1 text-xs text-[#958896]">
        {savedAt
          ? `Atualizado em ${new Date(savedAt).toLocaleString("pt-BR")}`
          : "Prontuário ainda não preenchido."}
      </p>
      <div className="mt-4 rounded-xl border border-[#e4d7e6] bg-[#faf7fb] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#665866]">
              Assistente de evolução
            </p>
            <p className="mt-1 text-[11px] text-[#958896]">
              Gera um rascunho local a partir da última sessão. Nada é salvo
              antes da revisão.
            </p>
          </div>
          <button
            type="button"
            onClick={generateDraft}
            disabled={isDrafting}
            className="h-9 rounded-lg border border-[#e6d9e8] bg-white px-3 text-xs font-semibold text-[#765b78] disabled:opacity-60"
          >
            {isDrafting ? "Gerando..." : "Gerar rascunho"}
          </button>
        </div>
        {draftNotice && (
          <p className="mt-2 text-xs text-[#63816a]">{draftNotice}</p>
        )}
      </div>
      <div className="mt-5 grid gap-5">
        {fields.map((field) => (
          <label
            key={field.key}
            className="text-sm font-medium text-[#665866]"
          >
            {field.label}
            <textarea
              rows={field.rows}
              value={record[field.key]}
              onChange={(event) =>
                setRecord((current) => ({
                  ...current,
                  [field.key]: event.target.value,
                }))
              }
              className="mt-2 w-full resize-none rounded-xl border border-[#eee7ef] bg-white px-3.5 py-3 text-sm leading-6 text-[#4c3b4e] outline-none transition focus:border-[#c5a6c8] focus:ring-4 focus:ring-[#f4eaf5]"
            />
          </label>
        ))}
        {error && (
          <p role="alert" className="text-sm text-[#9a574f]">
            {error}
          </p>
        )}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={saveRecord}
            disabled={isSaving}
            className="h-11 rounded-xl bg-[#684d6c] px-5 text-sm font-semibold text-white transition hover:bg-[#583e5c] disabled:cursor-wait disabled:opacity-60"
          >
            {isSaving ? "Salvando..." : "Salvar prontuário"}
          </button>
        </div>
      </div>
    </div>
  );
}
