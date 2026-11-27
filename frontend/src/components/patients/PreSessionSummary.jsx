import { useAuth } from "@clerk/react";
import { useState } from "react";
import {
  FaArrowRight,
  FaClipboardList,
  FaRotate,
  FaShieldHeart,
  FaTriangleExclamation,
} from "react-icons/fa6";
import { apiRequest } from "../../lib/api";

function ItemList({ title, items, icon: Icon }) {
  if (!items?.length) return null;
  return (
    <div className="rounded-xl bg-white p-3.5">
      <p className="flex items-center gap-2 text-xs font-semibold text-[#665866]">
        <Icon aria-hidden="true" className="text-[#8c628f]" />
        {title}
      </p>
      <ul className="mt-2 space-y-1.5 text-xs leading-5 text-[#766579]">
        {items.map((item, index) => (
          <li key={`${item}-${index}`} className="flex gap-2">
            <span className="mt-2 size-1 shrink-0 rounded-full bg-[#b79bb9]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function PreSessionSummary({ patientId }) {
  const { getToken } = useAuth();
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const generate = async () => {
    setIsLoading(true);
    setError("");
    try {
      const data = await apiRequest(
        `/patients/${patientId}/clinical-assistant/summary`,
        getToken,
      );
      setSummary(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="mb-5 rounded-2xl border border-[#e4d7e6] bg-[#f8f3f9] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-[#59475c]">
            <FaShieldHeart aria-hidden="true" className="text-[#86598a]" />
            Resumo para a próxima sessão
          </p>
          <p className="mt-1 text-xs text-[#958896]">
            Assistente local com os registros existentes; nenhum dado é enviado
            a terceiros.
          </p>
        </div>
        <button
          type="button"
          onClick={generate}
          disabled={isLoading}
          className="flex h-10 items-center gap-2 rounded-xl bg-[#684d6c] px-4 text-xs font-semibold text-white disabled:cursor-wait disabled:opacity-60"
        >
          <FaRotate aria-hidden="true" className={isLoading ? "animate-spin" : ""} />
          {isLoading
            ? "Preparando..."
            : summary
              ? "Atualizar resumo"
              : "Preparar próxima sessão"}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-[#9a574f]">
          {error}
        </p>
      )}

      {summary && (
        <div className="mt-4">
          <p className="rounded-xl border border-[#e6d9e8] bg-white px-3.5 py-3 text-[11px] leading-5 text-[#877b89]">
            {summary.disclaimer}
          </p>
          {summary.nextAppointment && (
            <p className="mt-3 text-xs font-medium text-[#765b78]">
              Próximo atendimento: {summary.nextAppointment.date} às{" "}
              {summary.nextAppointment.time} · {summary.nextAppointment.modality}
            </p>
          )}

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <ItemList
              title="Pontos da última sessão"
              icon={FaClipboardList}
              items={summary.lastSession?.summary}
            />
            <ItemList
              title="Tarefas combinadas"
              icon={FaArrowRight}
              items={summary.lastSession?.tasks}
            />
            <ItemList
              title="Temas recorrentes"
              icon={FaRotate}
              items={summary.recurringThemes}
            />
            <ItemList
              title="Pendências"
              icon={FaTriangleExclamation}
              items={summary.pendingItems}
            />
          </div>

          {!!summary.importantObservations?.length && (
            <div className="mt-3 rounded-xl bg-[#fff8ef] p-3.5">
              <p className="text-xs font-semibold text-[#8e6840]">
                Observações importantes
              </p>
              <ul className="mt-2 space-y-1 text-xs leading-5 text-[#8e745b]">
                {summary.importantObservations.map((item, index) => (
                  <li key={`${item}-${index}`}>• {item}</li>
                ))}
              </ul>
            </div>
          )}

          {!summary.lastSession && (
            <p className="mt-3 text-xs text-[#958896]">
              Ainda não há uma sessão anterior para resumir. Objetivos e
              pendências existentes serão mostrados quando disponíveis.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
