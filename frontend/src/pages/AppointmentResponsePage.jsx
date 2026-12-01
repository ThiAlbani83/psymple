import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { FaCalendarCheck, FaShieldHeart } from "react-icons/fa6";
import logo from "../assets/logo.png";

function responseApi(path, options) {
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:3001";
  return fetch(`${baseUrl}/api/appointment-responses${path}`, options).then(
    async (response) => {
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error || "Não foi possível concluir a solicitação.");
      }
      return data;
    },
  );
}

function formatDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
}

export default function AppointmentResponsePage() {
  const { token } = useParams();
  const [searchParams] = useSearchParams();
  const [appointment, setAppointment] = useState(null);
  const [note, setNote] = useState("");
  const [isRescheduling, setIsRescheduling] = useState(
    searchParams.get("acao") === "reagendar",
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;
    responseApi(`/${token}`)
      .then((data) => {
        if (isActive) {
          setAppointment(data);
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
  }, [token]);

  const submit = async (action) => {
    setIsSaving(true);
    setError("");
    try {
      const data = await responseApi(`/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note }),
      });
      setAppointment((current) => ({
        ...current,
        confirmationStatus: data.confirmationStatus,
      }));
      setMessage(data.message);
      setIsRescheduling(false);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#faf8fb] px-5 py-8">
      <div className="mx-auto max-w-lg">
        <img src={logo} alt="Psymple" className="mx-auto h-12 w-48 object-cover" />
        <section className="mt-8 rounded-3xl border border-[#eee7ef] bg-white p-6 text-center shadow-[0_15px_45px_rgba(74,40,64,0.08)] sm:p-9">
          {isLoading ? (
            <p className="text-sm text-[#958896]">Carregando agendamento...</p>
          ) : error && !appointment ? (
            <p role="alert" className="text-sm text-[#9a574f]">
              {error}
            </p>
          ) : (
            <>
              <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#f4eaf5] text-[#86598a]">
                <FaCalendarCheck aria-hidden="true" />
              </span>
              <h1 className="mt-5 text-2xl font-semibold text-[#3e3141]">
                {appointment.patientFirstName}, confirme sua sessão
              </h1>
              <p className="mt-3 text-sm capitalize leading-6 text-[#877b89]">
                {formatDate(appointment.date)} às {appointment.time}
                <br />
                Atendimento {appointment.modality.toLowerCase()}
              </p>

              {message ? (
                <p
                  role="status"
                  className="mt-6 rounded-xl bg-[#edf5ef] px-4 py-3 text-sm font-semibold text-[#63816a]"
                >
                  {message}
                </p>
              ) : appointment.confirmationStatus === "confirmed" ? (
                <p className="mt-6 rounded-xl bg-[#edf5ef] px-4 py-3 text-sm font-semibold text-[#63816a]">
                  Este agendamento já está confirmado.
                </p>
              ) : (
                <>
                  {isRescheduling ? (
                    <label className="mt-6 block text-left text-sm font-medium text-[#665866]">
                      Como podemos ajudar com o reagendamento?
                      <textarea
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        maxLength={500}
                        rows={4}
                        placeholder="Informe dias ou horários que funcionam melhor para você."
                        className="mt-2 w-full resize-none rounded-xl border border-[#eee7ef] px-3.5 py-3 text-sm leading-6 outline-none focus:border-[#c5a6c8]"
                      />
                    </label>
                  ) : (
                    <p className="mt-6 text-sm leading-6 text-[#877b89]">
                      A confirmação ajuda seu profissional a organizar a agenda.
                    </p>
                  )}

                  {error && (
                    <p role="alert" className="mt-3 text-sm text-[#9a574f]">
                      {error}
                    </p>
                  )}

                  <div className="mt-6 grid gap-3">
                    {!isRescheduling && (
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => submit("confirm")}
                        className="h-12 rounded-xl bg-[#684d6c] text-sm font-semibold text-white disabled:opacity-60"
                      >
                        {isSaving ? "Confirmando..." : "Confirmar presença"}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() =>
                        isRescheduling
                          ? submit("reschedule")
                          : setIsRescheduling(true)
                      }
                      className="h-12 rounded-xl border border-[#d8c9da] text-sm font-semibold text-[#765b78] disabled:opacity-60"
                    >
                      {isRescheduling
                        ? "Solicitar reagendamento"
                        : "Preciso reagendar"}
                    </button>
                    {isRescheduling && (
                      <button
                        type="button"
                        onClick={() => setIsRescheduling(false)}
                        className="text-sm font-medium text-[#958896]"
                      >
                        Voltar
                      </button>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </section>
        <p className="mt-5 flex items-center justify-center gap-2 text-xs text-[#99899a]">
          <FaShieldHeart aria-hidden="true" />
          Este link é exclusivo para o seu agendamento.
        </p>
      </div>
    </main>
  );
}
