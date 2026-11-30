import { useAuth } from "@clerk/react";
import { useCallback, useEffect, useState } from "react";
import { FaCopy, FaPen, FaPlus, FaTrash } from "react-icons/fa6";
import { apiRequest } from "../lib/api";

const defaultFields = [
  { key: "summary", label: "Resumo da sessão", content: "" },
  { key: "interventions", label: "Intervenções realizadas", content: "" },
  { key: "observations", label: "Observações clínicas", content: "" },
  { key: "plan", label: "Próximos passos", content: "" },
];

const emptyTemplate = {
  name: "",
  approach: "Personalizado",
  summary: "",
  interventions: "",
  observations: "",
  plan: "",
  fields: defaultFields,
};

function editableTemplate(template) {
  return {
    ...template,
    fields:
      template.fields?.length
        ? template.fields.map((field) => ({ ...field }))
        : defaultFields.map((field) => ({
            ...field,
            content: template[field.key] || "",
          })),
  };
}

export default function ClinicalTemplatesPage() {
  const { getToken } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [draft, setDraft] = useState(emptyTemplate);
  const [editingId, setEditingId] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [showPresets, setShowPresets] = useState(
    () => localStorage.getItem("psych.showClinicalPresets") !== "false",
  );

  const loadTemplates = useCallback(async () => {
    const data = await apiRequest("/clinical-templates", getToken);
    setTemplates(data);
    setError("");
  }, [getToken]);

  useEffect(() => {
    let isActive = true;
    apiRequest("/clinical-templates", getToken)
      .then((data) => {
        if (isActive) setTemplates(data);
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
  }, [getToken]);

  const openNew = () => {
    setDraft({ ...emptyTemplate, fields: defaultFields.map((field) => ({ ...field })) });
    setEditingId("");
    setIsFormOpen(true);
    setError("");
  };

  const editTemplate = (template) => {
    setDraft(editableTemplate(template));
    setEditingId(template.isPreset ? "" : template.id);
    setIsFormOpen(true);
    setError("");
  };

  const duplicateTemplate = (template) => {
    setDraft({
      ...editableTemplate(template),
      name: `${template.name} personalizado`,
    });
    setEditingId("");
    setIsFormOpen(true);
    setError("");
  };

  const closeForm = () => {
    setDraft(emptyTemplate);
    setEditingId("");
    setIsFormOpen(false);
  };

  const saveTemplate = async () => {
    if (
      !draft.name.trim() ||
      draft.fields.length === 0 ||
      draft.fields.some((field) => !field.label.trim())
    ) {
      setError("Informe o nome do modelo e o título de todos os campos.");
      return;
    }
    setIsSaving(true);
    setError("");
    try {
      await apiRequest(
        `/clinical-templates${editingId ? `/${editingId}` : ""}`,
        getToken,
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify(draft),
        },
      );
      await loadTemplates();
      closeForm();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const removeTemplate = async (template) => {
    if (!window.confirm(`Excluir o modelo “${template.name}”?`)) return;
    setError("");
    try {
      await apiRequest(`/clinical-templates/${template.id}`, getToken, {
        method: "DELETE",
      });
      await loadTemplates();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <main className="h-screen min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-5 py-7 sm:px-8 sm:py-9">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#3e3141] sm:text-[30px]">
              Modelos clínicos
            </h1>
            <p className="mt-1 text-sm text-[#877b89]">
              Crie estruturas de registro para cada abordagem e nota rápida.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex h-11 cursor-pointer items-center gap-3 rounded-xl border border-[#eee7ef] bg-white px-4 text-sm font-medium text-[#665866]">
              <input
                type="checkbox"
                checked={showPresets}
                onChange={(event) => {
                  setShowPresets(event.target.checked);
                  localStorage.setItem(
                    "psych.showClinicalPresets",
                    String(event.target.checked),
                  );
                }}
                className="size-4 accent-[#684d6c]"
              />
              Mostrar modelos prontos
            </label>
            <button
              type="button"
              onClick={openNew}
              className="flex h-11 items-center gap-2 rounded-xl bg-[#684d6c] px-4 text-sm font-semibold text-white"
            >
              <FaPlus aria-hidden="true" className="text-xs" />
              Novo modelo
            </button>
          </div>
        </header>

        {isFormOpen && (
          <section className="mt-7 rounded-2xl border border-[#f0eaf1] bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold text-[#453748]">
              {editingId ? "Editar modelo" : "Novo modelo personalizado"}
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-[#665866]">
                Nome
                <input
                  value={draft.name}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3.5 text-sm outline-none focus:border-[#c5a6c8]"
                />
              </label>
              <label className="text-sm font-medium text-[#665866]">
                Abordagem
                <select
                  value={draft.approach}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      approach: event.target.value,
                    }))
                  }
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3.5 text-sm"
                >
                  <option>Personalizado</option>
                  <option>TCC</option>
                  <option>Psicanálise</option>
                  <option>Humanista</option>
                  <option>Infantil</option>
                  <option>Primeira consulta</option>
                  <option>Avaliação de alta</option>
                </select>
              </label>
            </div>
            <div className="mt-5 space-y-3">
              {draft.fields.map((field, index) => (
                <div
                  key={`${field.key}-${index}`}
                  className="grid gap-3 rounded-xl border border-[#eee7ef] bg-[#fcfafc] p-3 md:grid-cols-[220px_minmax(0,1fr)_36px]"
                >
                <label className="text-sm font-medium text-[#665866]">
                  Nome do campo
                  <input
                    value={field.label}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        fields: current.fields.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, label: event.target.value }
                            : item,
                        ),
                      }))
                    }
                    className="mt-2 h-10 w-full rounded-lg border border-[#eee7ef] bg-white px-3 text-sm outline-none"
                  />
                </label>
                <label className="text-sm font-medium text-[#665866]">
                  Conteúdo inicial
                  <textarea
                    rows={4}
                    value={field.content}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        fields: current.fields.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, content: event.target.value }
                            : item,
                        ),
                      }))
                    }
                    className="mt-2 w-full resize-none rounded-xl border border-[#eee7ef] px-3.5 py-3 text-sm leading-6 outline-none focus:border-[#c5a6c8]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      fields: current.fields.filter(
                        (_, fieldIndex) => fieldIndex !== index,
                      ),
                    }))
                  }
                  aria-label={`Excluir campo ${field.label}`}
                  className="flex size-9 items-center justify-center self-end rounded-lg text-[#a38da5] hover:bg-[#fff3f0] hover:text-[#9a574f]"
                >
                  <FaTrash aria-hidden="true" className="text-xs" />
                </button>
                </div>
              ))}
              {draft.fields.length === 0 && (
                <p className="rounded-xl border border-dashed border-[#e6d9e8] px-4 py-5 text-center text-xs text-[#958896]">
                  O modelo está sem campos. Adicione ao menos um campo.
                </p>
              )}
              <button
                type="button"
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    fields: [
                      ...current.fields,
                      {
                        key: `custom_${Date.now()}`,
                        label: "Novo campo",
                        content: "",
                      },
                    ],
                  }))
                }
                className="text-xs font-semibold text-[#765b78]"
              >
                + Adicionar campo
              </button>
            </div>
            {error && (
              <p role="alert" className="mt-4 text-sm text-[#9a574f]">
                {error}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeForm}
                className="h-10 rounded-xl border border-[#eee7ef] px-4 text-sm font-semibold text-[#765b78]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={saveTemplate}
                disabled={isSaving}
                className="h-10 rounded-xl bg-[#684d6c] px-5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {isSaving ? "Salvando..." : "Salvar modelo"}
              </button>
            </div>
          </section>
        )}

        {isLoading ? (
          <p className="mt-8 text-center text-sm text-[#958896]">
            Carregando modelos...
          </p>
        ) : (
          <section className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {templates
              .filter((template) => showPresets || !template.isPreset)
              .map((template) => (
              <article
                key={template.id}
                className="rounded-2xl border border-[#f0eaf1] bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="rounded-full bg-[#f4eaf5] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#86598a]">
                      {template.approach}
                    </span>
                    <h2 className="mt-3 text-base font-semibold text-[#4a3c4c]">
                      {template.name}
                    </h2>
                  </div>
                  <span className="rounded-full bg-[#faf7fb] px-2 py-1 text-[10px] text-[#99899a]">
                    {template.isPreset ? "Padrão" : "Meu modelo"}
                  </span>
                </div>
                <p className="mt-3 line-clamp-3 whitespace-pre-line text-sm leading-6 text-[#877b89]">
                  {template.fields?.length
                    ? `${template.fields.length} campos personalizados: ${template.fields
                        .map((field) => field.label)
                        .join(", ")}`
                    : template.summary || "Estrutura de notas personalizável."}
                </p>
                <div className="mt-5 flex gap-2 border-t border-[#f3eef3] pt-4">
                  {template.isPreset ? (
                    <button
                      type="button"
                      onClick={() => duplicateTemplate(template)}
                      className="flex h-9 items-center gap-2 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78]"
                    >
                      <FaCopy aria-hidden="true" />
                      Personalizar
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => editTemplate(template)}
                        className="flex h-9 items-center gap-2 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78]"
                      >
                        <FaPen aria-hidden="true" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTemplate(template)}
                        className="flex size-9 items-center justify-center rounded-lg text-[#a38da5]"
                        aria-label={`Excluir ${template.name}`}
                      >
                        <FaTrash aria-hidden="true" className="text-xs" />
                      </button>
                    </>
                  )}
                </div>
              </article>
              ))}
          </section>
        )}
      </div>
    </main>
  );
}
