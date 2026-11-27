import { useAuth } from "@clerk/react";
import { useEffect, useState } from "react";
import { FaFileCirclePlus, FaPen } from "react-icons/fa6";
import { apiRequest } from "../../lib/api";

export default function Anamnesis({ patientId }) {
  const { getToken } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [records, setRecords] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [draft, setDraft] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;
    Promise.all([
      apiRequest("/anamnesis-templates", getToken),
      apiRequest(`/patients/${patientId}/anamnesis`, getToken),
    ])
      .then(([loadedTemplates, loadedRecords]) => {
        if (!isActive) return;
        setTemplates(loadedTemplates);
        setRecords(loadedRecords);
        setError("");
      })
      .catch((requestError) => {
        if (isActive) setError(requestError.message);
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });
    return () => {
      isActive = false;
    };
  }, [getToken, patientId]);

  const startNew = () => {
    const template = templates.find((item) => item.id === selectedTemplateId);
    if (!template) return;
    setDraft({
      templateId: template.id,
      templateName: template.name,
      sections: template.sections.map((section) => ({
        ...section,
        answer: "",
      })),
    });
    setError("");
  };

  const editRecord = (record) => {
    setDraft({ ...record, sections: record.sections.map((section) => ({ ...section })) });
    setSelectedTemplateId(record.templateId || "");
    setError("");
  };

  const save = async () => {
    setIsSaving(true);
    setError("");
    try {
      const saved = await apiRequest(
        `/patients/${patientId}/anamnesis${draft.id ? `/${draft.id}` : ""}`,
        getToken,
        {
          method: draft.id ? "PATCH" : "POST",
          body: JSON.stringify(draft),
        },
      );
      setRecords((current) =>
        draft.id
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...current],
      );
      setDraft(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="p-6 text-sm text-[#958896]">Carregando anamnese...</div>;
  }

  return (
    <div className="p-5 sm:p-6">
      {!draft && (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-[240px] flex-1 text-xs font-medium text-[#766579]">
              Modelo de anamnese
              <select
                value={selectedTemplateId}
                onChange={(event) => setSelectedTemplateId(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] bg-white px-3 text-sm"
              >
                <option value="">Selecione um modelo</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.audience} — {template.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={startNew}
              disabled={!selectedTemplateId}
              className="flex h-10 items-center gap-2 rounded-lg bg-[#684d6c] px-4 text-xs font-semibold text-white disabled:opacity-50"
            >
              <FaFileCirclePlus aria-hidden="true" />
              Nova anamnese
            </button>
          </div>

          <div className="mt-6 space-y-3">
            {records.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#e6d9e8] px-4 py-8 text-center text-sm text-[#958896]">
                Nenhuma anamnese registrada para este paciente.
              </p>
            ) : (
              records.map((record) => (
                <article
                  key={record.id}
                  className="rounded-xl border border-[#eee7ef] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#4a3c4c]">
                        {record.templateName}
                      </p>
                      <p className="mt-1 text-[11px] text-[#958896]">
                        Atualizada em{" "}
                        {new Date(record.updatedAt).toLocaleString("pt-BR")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => editRecord(record)}
                      className="flex h-9 items-center gap-2 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78]"
                    >
                      <FaPen aria-hidden="true" />
                      Editar
                    </button>
                  </div>
                  <p className="mt-3 text-xs text-[#877b89]">
                    {record.sections.filter((section) => section.answer.trim()).length}
                    {" de "}
                    {record.sections.length} seções preenchidas
                  </p>
                </article>
              ))
            )}
          </div>
        </>
      )}

      {draft && (
        <section>
          <div className="mb-5">
            <h2 className="text-base font-semibold text-[#453748]">
              {draft.templateName}
            </h2>
            <p className="mt-1 text-xs text-[#958896]">
              Preencha conforme o relato e a observação clínica.
            </p>
          </div>
          <div className="space-y-5">
            {draft.sections.map((section, index) => (
              <label
                key={`${section.title}-${index}`}
                className="block text-sm font-medium text-[#665866]"
              >
                {section.title}
                <span className="mt-1 block text-xs font-normal leading-5 text-[#958896]">
                  {section.prompt}
                </span>
                <textarea
                  rows={4}
                  value={section.answer}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      sections: current.sections.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, answer: event.target.value }
                          : item,
                      ),
                    }))
                  }
                  className="mt-2 w-full resize-none rounded-xl border border-[#eee7ef] px-3.5 py-3 text-sm leading-6 outline-none focus:border-[#c5a6c8]"
                />
              </label>
            ))}
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="h-10 rounded-xl border border-[#eee7ef] px-4 text-sm font-semibold text-[#765b78]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={save}
              disabled={isSaving}
              className="h-10 rounded-xl bg-[#684d6c] px-5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {isSaving ? "Salvando..." : "Salvar anamnese"}
            </button>
          </div>
        </section>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-[#9a574f]">
          {error}
        </p>
      )}
    </div>
  );
}
