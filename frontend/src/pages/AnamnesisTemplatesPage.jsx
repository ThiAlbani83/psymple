import { useAuth } from "@clerk/react";
import { useCallback, useEffect, useState } from "react";
import { FaCopy, FaPen, FaPlus, FaTrash } from "react-icons/fa6";
import { apiRequest } from "../lib/api";

const emptyTemplate = {
  name: "",
  description: "",
  audience: "Personalizado",
  sections: [{ title: "", prompt: "" }],
};

export default function AnamnesisTemplatesPage() {
  const { getToken } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [draft, setDraft] = useState(emptyTemplate);
  const [editingId, setEditingId] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [showPresets, setShowPresets] = useState(
    () => localStorage.getItem("psych.showAnamnesisPresets") !== "false",
  );

  const loadTemplates = useCallback(async () => {
    const data = await apiRequest("/anamnesis-templates", getToken);
    setTemplates(data);
    setError("");
  }, [getToken]);

  useEffect(() => {
    let isActive = true;
    apiRequest("/anamnesis-templates", getToken)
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
    setDraft(emptyTemplate);
    setEditingId("");
    setIsEditing(true);
    setError("");
  };

  const openTemplate = (template, duplicate = false) => {
    setDraft({
      name: duplicate ? `${template.name} personalizado` : template.name,
      description: template.description,
      audience: template.audience,
      sections: template.sections.map((section) => ({ ...section })),
    });
    setEditingId(duplicate || template.isPreset ? "" : template.id);
    setIsEditing(true);
    setError("");
  };

  const updateSection = (index, field, value) => {
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section, sectionIndex) =>
        sectionIndex === index ? { ...section, [field]: value } : section,
      ),
    }));
  };

  const save = async () => {
    if (
      !draft.name.trim() ||
      draft.sections.some(
        (section) => !section.title.trim() || !section.prompt.trim(),
      )
    ) {
      setError("Preencha o nome e o título e pergunta de todas as seções.");
      return;
    }
    setIsSaving(true);
    setError("");
    try {
      await apiRequest(
        `/anamnesis-templates${editingId ? `/${editingId}` : ""}`,
        getToken,
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify(draft),
        },
      );
      await loadTemplates();
      setIsEditing(false);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const remove = async (template) => {
    if (!window.confirm(`Excluir o modelo “${template.name}”?`)) return;
    try {
      await apiRequest(`/anamnesis-templates/${template.id}`, getToken, {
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
              Modelos de anamnese
            </h1>
            <p className="mt-1 text-sm text-[#877b89]">
              Roteiros prontos e formulários personalizados para a avaliação
              inicial.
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
                    "psych.showAnamnesisPresets",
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

        {isEditing && (
          <section className="mt-7 rounded-2xl border border-[#f0eaf1] bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold text-[#453748]">
              {editingId ? "Editar modelo" : "Novo modelo personalizado"}
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_180px]">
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
                Público
                <select
                  value={draft.audience}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      audience: event.target.value,
                    }))
                  }
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3 text-sm"
                >
                  <option>Personalizado</option>
                  <option>Adulto</option>
                  <option>Adolescente</option>
                  <option>Criança</option>
                  <option>Família</option>
                </select>
              </label>
              <label className="text-sm font-medium text-[#665866] sm:col-span-2">
                Descrição
                <input
                  value={draft.description}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3.5 text-sm outline-none"
                />
              </label>
            </div>

            <div className="mt-6 space-y-3">
              {draft.sections.map((section, index) => (
                <div
                  key={index}
                  className="grid items-end gap-3 rounded-xl border border-[#eee7ef] bg-[#fcfafc] p-3 md:grid-cols-[0.65fr_1.35fr_36px]"
                >
                  <label className="text-xs font-medium text-[#766579]">
                    Título da seção
                    <input
                      value={section.title}
                      onChange={(event) =>
                        updateSection(index, "title", event.target.value)
                      }
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] bg-white px-3 text-sm"
                    />
                  </label>
                  <label className="text-xs font-medium text-[#766579]">
                    Pergunta ou orientação
                    <input
                      value={section.prompt}
                      onChange={(event) =>
                        updateSection(index, "prompt", event.target.value)
                      }
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] bg-white px-3 text-sm"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((current) => ({
                        ...current,
                        sections: current.sections.filter(
                          (_, sectionIndex) => sectionIndex !== index,
                        ),
                      }))
                    }
                    disabled={draft.sections.length === 1}
                    aria-label={`Remover seção ${index + 1}`}
                    className="flex size-9 items-center justify-center rounded-lg text-[#a38da5] disabled:opacity-30"
                  >
                    <FaTrash aria-hidden="true" className="text-xs" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setDraft((current) => ({
                  ...current,
                  sections: [...current.sections, { title: "", prompt: "" }],
                }))
              }
              className="mt-3 text-xs font-semibold text-[#765b78]"
            >
              + Adicionar seção
            </button>
            {error && (
              <p role="alert" className="mt-4 text-sm text-[#9a574f]">
                {error}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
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
                {isSaving ? "Salvando..." : "Salvar modelo"}
              </button>
            </div>
          </section>
        )}

        {!isEditing &&
          (isLoading ? (
            <p className="mt-8 text-center text-sm text-[#958896]">
              Carregando modelos...
            </p>
          ) : (
            <section className="mt-7 grid gap-4 md:grid-cols-2">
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
                        {template.audience}
                      </span>
                      <h2 className="mt-3 text-base font-semibold text-[#4a3c4c]">
                        {template.name}
                      </h2>
                    </div>
                    <span className="text-[10px] text-[#99899a]">
                      {template.sections.length} seções
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-[#877b89]">
                    {template.description}
                  </p>
                  <div className="mt-5 flex gap-2 border-t border-[#f3eef3] pt-4">
                    {template.isPreset ? (
                      <button
                        type="button"
                        onClick={() => openTemplate(template, true)}
                        className="flex h-9 items-center gap-2 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78]"
                      >
                        <FaCopy aria-hidden="true" />
                        Personalizar
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => openTemplate(template)}
                          className="flex h-9 items-center gap-2 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78]"
                        >
                          <FaPen aria-hidden="true" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(template)}
                          aria-label={`Excluir ${template.name}`}
                          className="flex size-9 items-center justify-center rounded-lg text-[#a38da5]"
                        >
                          <FaTrash aria-hidden="true" className="text-xs" />
                        </button>
                      </>
                    )}
                  </div>
                </article>
                ))}
            </section>
          ))}
      </div>
    </main>
  );
}
