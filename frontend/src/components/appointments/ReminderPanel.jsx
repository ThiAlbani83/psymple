import { useAuth } from "@clerk/react";
import { useCallback, useEffect, useState } from "react";
import {
  FaCheck,
  FaClock,
  FaPaperPlane,
  FaTriangleExclamation,
} from "react-icons/fa6";
import { apiRequest } from "../../lib/api";

const communicationLabels = {
  reminder_24h: "Lembrete de 24 horas",
  reminder_2h: "Lembrete de 2 horas",
  online_2h: "Lembrete de sessão online",
  unconfirmed_alert: "Alerta de não confirmação",
  manual: "Envio ou resposta manual",
};

export default function ReminderPanel({
  appointment,
  isSaving,
  onSave,
}) {
  const { getToken } = useAuth();
  const [enabled, setEnabled] = useState(appointment.reminderEnabled);
  const [onlineMeetingUrl, setOnlineMeetingUrl] = useState(
    appointment.onlineMeetingUrl || "",
  );
  const [communications, setCommunications] = useState([]);
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");

  const loadCommunications = useCallback(async () => {
    setError("");
    try {
      const [data, draft] = await Promise.all([
        apiRequest(
          `/appointments/${appointment.id}/communications`,
          getToken,
        ),
        enabled
          ? apiRequest(
              `/appointments/${appointment.id}/whatsapp-draft`,
              getToken,
            )
          : Promise.resolve(null),
      ]);
      setCommunications(data);
      setWhatsappUrl(draft?.whatsappUrl || "");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  }, [appointment.id, enabled, getToken]);

  useEffect(() => {
    let isActive = true;

    Promise.all([
      apiRequest(`/appointments/${appointment.id}/communications`, getToken),
      appointment.reminderEnabled
        ? apiRequest(
            `/appointments/${appointment.id}/whatsapp-draft`,
            getToken,
          )
        : Promise.resolve(null),
    ])
      .then(([data, draft]) => {
        if (isActive) {
          setCommunications(data);
          setWhatsappUrl(draft?.whatsappUrl || "");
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
  }, [appointment.id, appointment.reminderEnabled, getToken]);

  const saveSettings = async () => {
    const saved = await onSave(appointment.id, {
      enabled,
      channel: "whatsapp",
      onlineMeetingUrl,
    });
    if (saved) {
      setError("");
      await loadCommunications();
    }
  };

  const registerReminderOpen = async () => {
    setIsSending(true);
    setError("");
    try {
      const communication = await apiRequest(
        `/appointments/${appointment.id}/communications`,
        getToken,
        { method: "POST" },
      );
      if (communication?.whatsappUrl) {
        setWhatsappUrl(communication.whatsappUrl);
      }
      await loadCommunications();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSending(false);
    }
  };

  const responseLabel =
    appointment.confirmationStatus === "confirmed"
      ? "Confirmado pelo paciente"
      : appointment.confirmationStatus === "reschedule_requested"
        ? "Reagendamento solicitado"
        : "Aguardando confirmação";

  return (
    <section className="w-full rounded-xl border border-[#eee7ef] bg-[#fcfafc] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#59475c]">
            Lembretes e confirmação
          </p>
          <p className="mt-1 text-xs text-[#958896]">{responseLabel}</p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            appointment.confirmationStatus === "confirmed"
              ? "bg-[#edf5ef] text-[#63816a]"
              : appointment.confirmationStatus === "reschedule_requested"
                ? "bg-[#fff0e8] text-[#a66f4c]"
                : "bg-[#fbf0e4] text-[#9a744d]"
          }`}
        >
          {appointment.confirmationStatus === "confirmed" ? (
            <FaCheck aria-hidden="true" />
          ) : (
            <FaClock aria-hidden="true" />
          )}
          {responseLabel}
        </span>
      </div>

      <div className="mt-4 grid items-end gap-3 md:grid-cols-[auto_minmax(220px,1.4fr)_auto]">
        <label className="flex h-10 items-center gap-2 rounded-lg border border-[#eee7ef] bg-white px-3 text-xs font-medium text-[#665866]">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
            className="size-4 accent-[#684d6c]"
          />
          Preparar lembretes
        </label>
        <p className="flex h-10 items-center rounded-lg bg-[#eef8f0] px-3 text-xs font-semibold text-[#477451]">
          WhatsApp Business
        </p>
        <label className="text-xs font-medium text-[#766579]">
          Link da sessão online
          <input
            value={onlineMeetingUrl}
            onChange={(event) => setOnlineMeetingUrl(event.target.value)}
            type="url"
            disabled={appointment.modality !== "Online"}
            placeholder="Opcional"
            className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] bg-white px-3 text-sm text-[#4c3b4e] outline-none disabled:bg-[#f5f2f5]"
          />
        </label>
        <button
          type="button"
          onClick={saveSettings}
          disabled={isSaving}
          className="h-10 rounded-lg bg-[#684d6c] px-4 text-xs font-semibold text-white disabled:opacity-60"
        >
          Salvar
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#eee7ef] pt-4">
        <div>
          <p className="text-xs font-semibold text-[#665866]">
            Histórico de comunicação
          </p>
          <p className="mt-1 text-[11px] text-[#a092a2]">
            Mensagens preparadas, aberturas e respostas ficam registradas.
          </p>
        </div>
        <a
          href={whatsappUrl || undefined}
          target="_blank"
          rel="noreferrer"
          onClick={(event) => {
            if (!whatsappUrl) {
              event.preventDefault();
              return;
            }
            registerReminderOpen();
          }}
          aria-disabled={!whatsappUrl || isSending || isSaving}
          className={`flex h-9 items-center gap-2 rounded-lg border border-[#e6d9e8] bg-white px-3 text-xs font-semibold text-[#765b78] ${
            !whatsappUrl || isSending || isSaving
              ? "pointer-events-none opacity-50"
              : ""
          }`}
        >
          <FaPaperPlane aria-hidden="true" />
          {isSending ? "Registrando..." : "Abrir WhatsApp"}
        </a>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-xs text-[#9a574f]">
          {error}
        </p>
      )}

      {isLoading ? (
        <p className="mt-3 text-xs text-[#958896]">Carregando histórico...</p>
      ) : communications.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-[#e6d9e8] p-3 text-xs text-[#958896]">
          Nenhuma comunicação registrada.
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          {communications.map((communication) => (
            <article
              key={communication.id}
              className="flex items-start gap-3 rounded-lg border border-[#eee7ef] bg-white p-3"
            >
              <span
                className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full ${
                  communication.status === "sent" ||
                  communication.status === "opened"
                    ? "bg-[#edf5ef] text-[#63816a]"
                    : "bg-[#fbf0e4] text-[#9a744d]"
                }`}
              >
                {communication.status === "sent" ||
                communication.status === "opened" ? (
                  <FaCheck aria-hidden="true" className="text-[10px]" />
                ) : (
                  <FaTriangleExclamation
                    aria-hidden="true"
                    className="text-[10px]"
                  />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#665866]">
                    {communicationLabels[communication.kind] || communication.kind}
                  </p>
                  <span className="text-[10px] uppercase tracking-wide text-[#a092a2]">
                    {communication.channel} · {communication.status}
                  </span>
                </div>
                <p className="mt-1 whitespace-pre-line text-xs leading-5 text-[#877b89]">
                  {communication.message}
                </p>
                <p className="mt-1.5 text-[10px] text-[#a092a2]">
                  {new Date(communication.createdAt).toLocaleString("pt-BR")}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
