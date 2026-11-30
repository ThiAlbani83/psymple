import { FaPlus } from "react-icons/fa6";
import SessionFormFields from "./SessionFormFields";

export default function SessionList({
  sessions,
  editingSessionId,
  sessionDraft,
  setSessionDraft,
  isCreatingSession,
  isLoading,
  isSaving,
  error,
  startEditingSession,
  cancelSessionEdit,
  saveSession,
  startNewSession,
  cancelNewSession,
  saveNewSession,
}) {
  return (
    <div className="px-5 sm:px-6">
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-[#fff3f0] px-4 py-3 text-sm text-[#9a574f]"
        >
          {error}
        </p>
      )}
      <div className="flex items-center justify-end border-b border-[#f3eef3] py-4">
        {!isCreatingSession && (
          <button
            type="button"
            onClick={startNewSession}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#684d6c] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#583e5c]"
          >
            <FaPlus aria-hidden="true" className="text-xs" />
            Nova sessão
          </button>
        )}
      </div>

      {isCreatingSession && sessionDraft && (
        <div className="border-b border-[#f3eef3] py-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#453748]">
              Registrar nova sessão
            </h3>
            <p className="mt-1 text-xs text-[#958896]">
              Preencha o registro clínico da sessão realizada.
            </p>
          </div>
          <SessionFormFields draft={sessionDraft} onChange={setSessionDraft} />
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={cancelNewSession}
              className="h-10 rounded-xl border border-[#eee7ef] px-4 text-sm font-semibold text-[#765b78]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={saveNewSession}
              disabled={isSaving}
              className="h-10 rounded-xl bg-[#684d6c] px-4 text-sm font-semibold text-white transition hover:bg-[#583e5c] disabled:cursor-wait disabled:opacity-60"
            >
              {isSaving ? "Salvando..." : "Salvar e arquivar sessão"}
            </button>
          </div>
        </div>
      )}

      <div className="divide-y divide-[#f3eef3]">
        {isLoading && (
          <p className="py-10 text-center text-sm text-[#958896]">
            Carregando sessões...
          </p>
        )}
        {!isLoading && sessions.length === 0 && !isCreatingSession && (
          <p className="py-10 text-center text-sm text-[#958896]">
            Nenhuma sessão registrada para este paciente.
          </p>
        )}
        {sessions.map((session) => {
          const isEditing = editingSessionId === session.id;
          return (
            <article key={session.id} className="py-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#4a3c4c]">
                    Sessão de acompanhamento
                  </p>
                  <p className="mt-1 text-xs text-[#958896]">
                    {session.date} às {session.time} · {session.type}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#edf5ef] px-2.5 py-1 text-[11px] font-semibold text-[#63816a]">
                    Arquivada
                  </span>
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => startEditingSession(session)}
                      className="h-8 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78] transition hover:bg-[#faf7fb]"
                    >
                      Editar sessão
                    </button>
                  )}
                </div>
              </div>

              {isEditing && sessionDraft ? (
                <div className="mt-4 grid gap-4">
                  <SessionFormFields draft={sessionDraft} onChange={setSessionDraft} />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={cancelSessionEdit}
                      className="h-10 rounded-xl border border-[#eee7ef] px-4 text-sm font-semibold text-[#765b78]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={saveSession}
                      disabled={isSaving}
                      className="h-10 rounded-xl bg-[#684d6c] px-4 text-sm font-semibold text-white transition hover:bg-[#583e5c] disabled:cursor-wait disabled:opacity-60"
                    >
                      {isSaving ? "Salvando..." : "Salvar e arquivar"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 grid gap-3">
                  {[
                    ["Resumo", session.summary],
                    ["Intervenções", session.interventions],
                    ["Observações", session.observations],
                    ["Próximos passos", session.plan],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p className="text-xs font-semibold text-[#958896]">{label}</p>
                      <p className="mt-1 text-sm leading-6 text-[#665866]">{value}</p>
                    </div>
                  ))}
                  {(session.customFields || []).map((field) => (
                    <div key={field.key}>
                      <p className="text-xs font-semibold text-[#958896]">
                        {field.label}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-[#665866]">
                        {field.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
