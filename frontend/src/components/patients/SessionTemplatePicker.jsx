import { useAuth } from "@clerk/react";
import { useEffect, useState } from "react";
import { FaBolt } from "react-icons/fa6";
import { apiRequest } from "../../lib/api";

const fields = ["summary", "interventions", "observations", "plan"];

export default function SessionTemplatePicker({ draft, onChange }) {
  const { getToken } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let isActive = true;
    apiRequest("/clinical-templates", getToken)
      .then((data) => {
        if (isActive) setTemplates(data);
      })
      .catch((requestError) => {
        if (isActive) setError(requestError.message);
      });
    return () => {
      isActive = false;
    };
  }, [getToken]);

  const applyTemplate = () => {
    const template = templates.find((item) => item.id === selectedId);
    if (!template) return;

    const hasExistingContent = fields.some((field) => draft[field]?.trim());
    if (
      hasExistingContent &&
      !window.confirm(
        "Preencher os campos vazios com este modelo? O texto já escrito será preservado.",
      )
    ) {
      return;
    }

    const nextDraft = { ...draft };
    let filled = 0;
    for (const field of fields) {
      if (!nextDraft[field]?.trim() && template[field]?.trim()) {
        nextDraft[field] = template[field];
        filled += 1;
      }
    }
    onChange(nextDraft);
    setNotice(
      filled
        ? `${filled} campo${filled === 1 ? "" : "s"} preenchido${
            filled === 1 ? "" : "s"
          } pelo modelo.`
        : "Nenhum campo estava vazio para preencher.",
    );
  };

  return (
    <section className="mb-5 rounded-xl border border-[#e9dfea] bg-[#faf7fb] p-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-[240px] flex-1 text-xs font-medium text-[#766579]">
          Modelo clínico ou nota rápida
          <select
            value={selectedId}
            onChange={(event) => {
              setSelectedId(event.target.value);
              setNotice("");
            }}
            className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] bg-white px-3 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8]"
          >
            <option value="">Selecione um modelo</option>
            {templates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.approach} — {template.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={!selectedId}
          onClick={applyTemplate}
          className="flex h-10 items-center gap-2 rounded-lg bg-[#684d6c] px-4 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FaBolt aria-hidden="true" />
          Aplicar aos campos vazios
        </button>
      </div>
      {notice && <p className="mt-2 text-xs text-[#63816a]">{notice}</p>}
      {error && (
        <p role="alert" className="mt-2 text-xs text-[#9a574f]">
          {error}
        </p>
      )}
    </section>
  );
}
