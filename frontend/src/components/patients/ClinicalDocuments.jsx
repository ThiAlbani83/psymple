import { useAuth } from "@clerk/react";
import { useEffect, useState } from "react";
import { FaFileCirclePlus, FaPrint, FaTrash } from "react-icons/fa6";
import { apiRequest } from "../../lib/api";

const documentTypes = [
  "Laudo psicológico",
  "Atestado",
  "Declaração",
  "Encaminhamento",
];

const templates = {
  "Laudo psicológico":
    "Identificação e demanda:\n\nProcedimentos e instrumentos utilizados:\n\nAnálise e resultados:\n\nConclusão:\n\nOrientações:",
  Atestado:
    "Atesto, para os devidos fins, que o(a) paciente esteve em atendimento psicológico nesta data, em horário a ser informado quando necessário.\n\nO conteúdo clínico é preservado sob sigilo profissional.",
  Declaração:
    "Declaro, para os devidos fins, que o(a) paciente encontra-se em acompanhamento psicológico.",
  Encaminhamento:
    "Encaminho o(a) paciente para avaliação e acompanhamento pelo profissional ou serviço indicado abaixo.\n\nMotivo do encaminhamento:\n\nObjetivo esperado:\n\nInformações relevantes:",
};

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function printDocument(documentItem, patient) {
  const popup = window.open("", "_blank", "width=820,height=1000");
  if (!popup) throw new Error("Permita pop-ups para visualizar o documento.");
  const issuedAt = new Date(documentItem.issuedAt).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const lines = [
    documentItem.professionalName,
    documentItem.professionalRegistration,
    documentItem.professionalDocument,
    documentItem.professionalAddress,
  ].filter(Boolean);
  popup.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escapeHtml(documentItem.title)}</title><style>body{font-family:Arial,sans-serif;color:#302833;margin:0;padding:0}.page{box-sizing:border-box;min-height:297mm;padding:24mm 22mm}.header{border-bottom:2px solid #765b78;padding-bottom:14px;margin-bottom:38px}.brand{font-size:13px;color:#765b78;font-weight:700;text-transform:uppercase;letter-spacing:1px}.professional{font-size:11px;color:#766579;line-height:1.6;margin-top:8px}h1{text-align:center;font-size:23px;margin:38px 0 12px}.patient{text-align:center;font-size:12px;color:#665866;margin-bottom:38px}.content{font-size:14px;line-height:1.9;white-space:pre-wrap}.date{margin-top:44px}.signature{margin:70px auto 0;width:70%;border-top:1px solid #4a3c4c;text-align:center;padding-top:8px;font-size:11px;color:#665866}@page{size:A4;margin:0}</style></head><body><main class="page"><header class="header"><div class="brand">${escapeHtml(documentItem.type)}</div><div class="professional">${lines.map(escapeHtml).join("<br>")}</div></header><h1>${escapeHtml(documentItem.title)}</h1><div class="patient">Paciente: <strong>${escapeHtml(patient.name)}</strong></div><div class="content">${escapeHtml(documentItem.content)}</div><p class="date content">${escapeHtml(issuedAt)}.</p><div class="signature">${escapeHtml(documentItem.professionalName || "Assinatura do(a) profissional")}<br>${escapeHtml(documentItem.professionalRegistration || "")}</div></main><script>window.print()</script></body></html>`);
  popup.document.close();
}

export default function ClinicalDocuments({ patient, patientId }) {
  const { getToken } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [type, setType] = useState("Atestado");
  const [title, setTitle] = useState("Atestado psicológico");
  const [content, setContent] = useState(templates.Atestado);
  const [issuedAt, setIssuedAt] = useState(
    () => new Date().toISOString().slice(0, 10),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    let isActive = true;
    apiRequest(`/patients/${patientId}/documents`, getToken)
      .then((data) => {
        if (isActive) {
          setDocuments(data);
          setError("");
        }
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

  const selectType = (nextType) => {
    setType(nextType);
    setTitle(nextType);
    setContent(templates[nextType]);
  };

  const create = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    try {
      const saved = await apiRequest(`/patients/${patientId}/documents`, getToken, {
        method: "POST",
        body: JSON.stringify({ type, title, content, issuedAt }),
      });
      setDocuments((current) => [saved, ...current]);
      setShowForm(false);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const remove = async (documentId) => {
    if (!window.confirm("Excluir este documento do histórico?")) return;
    setError("");
    try {
      await apiRequest(
        `/patients/${patientId}/documents/${documentId}`,
        getToken,
        { method: "DELETE" },
      );
      setDocuments((current) =>
        current.filter((item) => item.id !== documentId),
      );
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <div className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#453748]">
            Documentos emitidos
          </h2>
          <p className="mt-1 text-xs leading-5 text-[#958896]">
            Emita laudos, atestados, declarações e encaminhamentos.
          </p>
        </div>
        {!showForm && (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#684d6c] px-4 text-sm font-semibold text-white"
          >
            <FaFileCirclePlus aria-hidden="true" />
            Novo documento
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={create} className="mt-5 rounded-2xl border border-[#e9ddeb] bg-[#faf7fb] p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-[#665866]">
              Tipo
              <select
                value={type}
                onChange={(event) => selectType(event.target.value)}
                className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3 text-sm"
              >
                {documentTypes.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Data de emissão
              <input
                type="date"
                required
                value={issuedAt}
                onChange={(event) => setIssuedAt(event.target.value)}
                className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-[#665866] sm:col-span-2">
              Título
              <input
                required
                maxLength="200"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-[#665866] sm:col-span-2">
              Conteúdo
              <textarea
                required
                rows="12"
                maxLength="30000"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[#eee7ef] bg-white px-3.5 py-3 text-sm leading-6"
              />
            </label>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-[#99899a]">
            Os dados profissionais cadastrados nos relatórios são incluídos
            automaticamente no documento. Revise o conteúdo antes de emitir.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="h-10 rounded-xl border border-[#eee7ef] px-4 text-sm font-semibold text-[#765b78]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="h-10 rounded-xl bg-[#684d6c] px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {isSaving ? "Emitindo..." : "Emitir documento"}
            </button>
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-[#fff3f0] px-4 py-3 text-sm text-[#9a574f]">
          {error}
        </p>
      )}

      <div className="mt-6 divide-y divide-[#f3eef3]">
        {isLoading && (
          <p className="py-10 text-center text-sm text-[#958896]">
            Carregando documentos...
          </p>
        )}
        {!isLoading && documents.length === 0 && !showForm && (
          <p className="py-10 text-center text-sm text-[#958896]">
            Nenhum documento emitido para este paciente.
          </p>
        )}
        {documents.map((item) => (
          <article key={item.id} className="flex flex-wrap items-center gap-3 py-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#4a3c4c]">{item.title}</p>
              <p className="mt-1 text-xs text-[#958896]">
                {item.type} · Emitido em{" "}
                {new Date(item.issuedAt).toLocaleDateString("pt-BR")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => printDocument(item, patient)}
              className="flex h-9 items-center gap-2 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78]"
            >
              <FaPrint aria-hidden="true" />
              Visualizar e imprimir
            </button>
            <button
              type="button"
              onClick={() => remove(item.id)}
              aria-label={`Excluir ${item.title}`}
              className="flex size-9 items-center justify-center rounded-lg text-[#a38da5] hover:bg-[#fff3f0] hover:text-[#9a574f]"
            >
              <FaTrash aria-hidden="true" className="text-xs" />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
