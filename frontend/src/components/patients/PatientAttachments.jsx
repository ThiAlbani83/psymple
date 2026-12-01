import { useAuth } from "@clerk/react";
import { useEffect, useState } from "react";
import {
  FaArrowDown,
  FaFile,
  FaPaperclip,
  FaTrash,
} from "react-icons/fa6";
import { apiRequest } from "../../lib/api";

const categories = ["Encaminhamento", "Laudo", "Exame", "Declaração", "Outro"];

function fileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(bytes >= 1024 * 100 ? 0 : 1)} KB`;
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    reader.readAsDataURL(file);
  });
}

export default function PatientAttachments({ patientId }) {
  const { getToken } = useAuth();
  const [attachments, setAttachments] = useState([]);
  const [file, setFile] = useState(null);
  const [category, setCategory] = useState("Encaminhamento");
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;
    apiRequest(`/patients/${patientId}/attachments`, getToken)
      .then((data) => {
        if (isActive) {
          setAttachments(data);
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

  const upload = async (event) => {
    event.preventDefault();
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("O arquivo deve ter no máximo 2 MB.");
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      const data = await readFile(file);
      const saved = await apiRequest(
        `/patients/${patientId}/attachments`,
        getToken,
        {
          method: "POST",
          body: JSON.stringify({
            name: file.name,
            category,
            notes: notes.trim(),
            mimeType: file.type || "application/octet-stream",
            size: file.size,
            data,
          }),
        },
      );
      setAttachments((current) => [saved, ...current]);
      setFile(null);
      setNotes("");
      event.currentTarget.reset();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const download = async (attachmentId) => {
    setError("");
    try {
      const attachment = await apiRequest(
        `/patients/${patientId}/attachments/${attachmentId}`,
        getToken,
      );
      const link = document.createElement("a");
      link.href = attachment.data;
      link.download = attachment.name;
      link.click();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const remove = async (attachmentId) => {
    if (!window.confirm("Excluir este anexo permanentemente?")) return;
    setError("");
    try {
      await apiRequest(
        `/patients/${patientId}/attachments/${attachmentId}`,
        getToken,
        { method: "DELETE" },
      );
      setAttachments((current) =>
        current.filter((attachment) => attachment.id !== attachmentId),
      );
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <div className="p-5 sm:p-6">
      <div>
        <h2 className="text-base font-semibold text-[#453748]">Anexos do paciente</h2>
        <p className="mt-1 text-xs leading-5 text-[#958896]">
          Encaminhamentos, laudos, exames e outros documentos relacionados ao
          atendimento.
        </p>
      </div>

      <form
        onSubmit={upload}
        className="mt-5 grid gap-4 rounded-2xl border border-[#e9ddeb] bg-[#faf7fb] p-4 sm:grid-cols-[minmax(0,1fr)_180px]"
      >
        <label className="text-sm font-medium text-[#665866] sm:col-span-2">
          Arquivo
          <input
            type="file"
            required
            accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.txt,application/pdf,image/jpeg,image/png,image/webp,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
            className="mt-2 block w-full rounded-xl border border-dashed border-[#cdbdd0] bg-white p-3 text-xs text-[#665866] file:mr-3 file:rounded-lg file:border-0 file:bg-[#f0e6f2] file:px-3 file:py-2 file:font-semibold file:text-[#684d6c]"
          />
          <span className="mt-1.5 block text-[11px] text-[#99899a]">
            PDF, imagem, Word ou TXT. Máximo de 2 MB.
          </span>
        </label>
        <label className="text-sm font-medium text-[#665866]">
          Categoria
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3 text-sm"
          >
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-[#665866]">
          Observação
          <input
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength="1000"
            placeholder="Opcional"
            className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3 text-sm"
          />
        </label>
        <button
          type="submit"
          disabled={!file || isSaving}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#684d6c] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:col-start-2"
        >
          <FaPaperclip aria-hidden="true" />
          {isSaving ? "Enviando..." : "Anexar documento"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-[#fff3f0] px-4 py-3 text-sm text-[#9a574f]">
          {error}
        </p>
      )}

      <div className="mt-6 divide-y divide-[#f3eef3]">
        {isLoading && (
          <p className="py-10 text-center text-sm text-[#958896]">Carregando anexos...</p>
        )}
        {!isLoading && attachments.length === 0 && (
          <p className="py-10 text-center text-sm text-[#958896]">
            Nenhum documento anexado.
          </p>
        )}
        {attachments.map((attachment) => (
          <article key={attachment.id} className="flex items-start gap-3 py-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f3eaf4] text-[#86598a]">
              <FaFile aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#4a3c4c]">
                {attachment.name}
              </p>
              <p className="mt-1 text-xs text-[#958896]">
                {attachment.category} · {fileSize(attachment.size)} ·{" "}
                {new Date(attachment.createdAt).toLocaleDateString("pt-BR")}
              </p>
              {attachment.notes && (
                <p className="mt-2 text-xs leading-5 text-[#766579]">
                  {attachment.notes}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => download(attachment.id)}
              aria-label={`Baixar ${attachment.name}`}
              className="flex size-9 items-center justify-center rounded-lg border border-[#eee7ef] text-[#765b78] hover:bg-[#faf7fb]"
            >
              <FaArrowDown aria-hidden="true" className="text-xs" />
            </button>
            <button
              type="button"
              onClick={() => remove(attachment.id)}
              aria-label={`Excluir ${attachment.name}`}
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
