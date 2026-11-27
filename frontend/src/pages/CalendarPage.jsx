import { useMemo, useState } from "react";
import {
  FaChevronLeft,
  FaChevronRight,
  FaPlus,
  FaTrash,
} from "react-icons/fa6";
import { useNavigate } from "react-router-dom";
import { usePatients } from "../hooks/usePatients";
import { useAppointments } from "../hooks/useAppointments";
import ReminderPanel from "../components/appointments/ReminderPanel";

const weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function CalendarPage() {
  const navigate = useNavigate();
  const today = new Date();
  const { patients } = usePatients();
  const [visibleMonth, setVisibleMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedDate, setSelectedDate] = useState(toDateKey(today));
  const [showForm, setShowForm] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [time, setTime] = useState("09:00");
  const [modality, setModality] = useState("Presencial");
  const [notes, setNotes] = useState("");
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [onlineMeetingUrl, setOnlineMeetingUrl] = useState("");
  const [openReminderId, setOpenReminderId] = useState(null);
  const {
    appointments,
    isLoading: appointmentsLoading,
    isSaving,
    error: appointmentsError,
    createAppointment,
    deleteAppointment,
    updateAppointmentStatus,
    updateReminderSettings,
  } = useAppointments();

  const calendarDays = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const previousMonthDays = new Date(year, month, 0).getDate();
    const cells = [];

    for (let index = 0; index < 42; index += 1) {
      let date;
      let outsideMonth = false;

      if (index < firstDay) {
        date = new Date(year, month - 1, previousMonthDays - firstDay + index + 1);
        outsideMonth = true;
      } else if (index >= firstDay + daysInMonth) {
        date = new Date(year, month + 1, index - firstDay - daysInMonth + 1);
        outsideMonth = true;
      } else {
        date = new Date(year, month, index - firstDay + 1);
      }

      cells.push({ date, outsideMonth });
    }

    return cells;
  }, [visibleMonth]);

  const selectedAppointments = appointments
    .filter((appointment) => appointment.date === selectedDate)
    .sort((first, second) => first.time.localeCompare(second.time));

  const getPatient = (id) =>
    patients.find((patient) => patient.id === id);

  const moveMonth = (offset) => {
    setVisibleMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + offset, 1),
    );
  };

  const selectDay = (date) => {
    setSelectedDate(toDateKey(date));
    setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  };

  const handleCreateAppointment = async (event) => {
    event.preventDefault();
    if (!patientId) return;

    const created = await createAppointment({
      date: selectedDate,
      time,
      patientId,
      modality,
      notes: notes.trim() || "Consulta psicológica",
      reminderEnabled,
      reminderChannel: "whatsapp",
      onlineMeetingUrl,
    });

    if (!created) return;

    setNotes("");
    setShowForm(false);
  };

  const removeAppointment = (id) => {
    deleteAppointment(id);
  };

  const changeAppointmentStatus = async (appointment, status) => {
    const updated = await updateAppointmentStatus(appointment.id, status);

    if (status === "Realizado" && updated?.sessionId) {
      const search = new URLSearchParams({
        aba: "sessoes",
        sessao: updated.sessionId,
      });
      navigate(`/pacientes/${appointment.patientId}?${search.toString()}`);
    }
  };

  const monthLabel = visibleMonth.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });

  return (
    <main className="h-screen min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-7 sm:px-8 sm:py-9 lg:px-11">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#3e3141] sm:text-[30px]">
              Calendário
            </h1>
            <p className="mt-1 text-sm text-[#877b89]">
              Organize horários e acompanhe os atendimentos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((current) => !current)}
            className="flex h-11 items-center gap-2 rounded-xl bg-[#684d6c] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#583e5c]"
          >
            <FaPlus aria-hidden="true" className="text-xs" />
            Novo agendamento
          </button>
        </header>

        {appointmentsError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-[#f0d8d3] bg-[#fff3f0] px-4 py-3.5 text-sm text-[#9a574f]"
          >
            {appointmentsError}
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleCreateAppointment}
            className="mb-6 rounded-2xl border border-[#f0eaf1] bg-white p-5 shadow-[0_3px_14px_rgba(74,40,64,0.03)]"
          >
            <h2 className="text-base font-semibold text-[#453748]">
              Novo agendamento
            </h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-[1.2fr_1fr_0.7fr_0.8fr_1.2fr]">
              <label className="text-sm font-medium text-[#665866]">
                Data
                <input
                  type="date"
                  required
                  value={selectedDate}
                  onChange={(event) => selectDay(new Date(`${event.target.value}T12:00:00`))}
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3.5 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8] focus:ring-4 focus:ring-[#f4eaf5]"
                />
              </label>
              <label className="text-sm font-medium text-[#665866]">
                Paciente
                <select
                  value={patientId}
                  onChange={(event) => setPatientId(event.target.value)}
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3.5 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8] focus:ring-4 focus:ring-[#f4eaf5]"
                >
                  <option value="" disabled>
                    {patients.length
                      ? "Selecione um paciente"
                      : "Cadastre um paciente primeiro"}
                  </option>
                  {patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-[#665866]">
                Horário
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3.5 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8] focus:ring-4 focus:ring-[#f4eaf5]"
                />
              </label>
              <label className="text-sm font-medium text-[#665866]">
                Modalidade
                <select
                  value={modality}
                  onChange={(event) => setModality(event.target.value)}
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3.5 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8] focus:ring-4 focus:ring-[#f4eaf5]"
                >
                  <option>Presencial</option>
                  <option>Online</option>
                </select>
              </label>
              <label className="text-sm font-medium text-[#665866]">
                Observação
                <input
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Ex.: sessão de acompanhamento"
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3.5 text-sm text-[#4c3b4e] outline-none placeholder:text-[#ad9ead] focus:border-[#c5a6c8] focus:ring-4 focus:ring-[#f4eaf5]"
                />
              </label>
              <label className="flex h-11 items-center gap-3 rounded-xl border border-[#eee7ef] px-3.5 text-sm font-medium text-[#665866] md:self-end">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(event) => setReminderEnabled(event.target.checked)}
                  className="size-4 accent-[#684d6c]"
                />
                Lembretes automáticos
              </label>
              <p className="flex h-11 items-center rounded-xl bg-[#eef8f0] px-3.5 text-sm font-medium text-[#477451] md:self-end">
                Envio assistido pelo WhatsApp
              </p>
              {modality === "Online" && (
                <label className="text-sm font-medium text-[#665866] md:col-span-2">
                  Link da sessão online
                  <input
                    type="url"
                    value={onlineMeetingUrl}
                    onChange={(event) => setOnlineMeetingUrl(event.target.value)}
                    placeholder="https://..."
                    className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3.5 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8]"
                  />
                </label>
              )}
            </div>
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
                disabled={!patientId || isSaving}
                className="h-10 rounded-xl bg-[#684d6c] px-4 text-sm font-semibold text-white transition hover:bg-[#583e5c] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? "Agendando..." : "Agendar"}
              </button>
            </div>
          </form>
        )}

        <section>
          <article className="overflow-hidden rounded-2xl border border-[#f0eaf1] bg-white shadow-[0_3px_14px_rgba(74,40,64,0.03)]">
            <div className="flex items-center justify-between border-b border-[#f0eaf1] px-4 py-4 sm:px-6">
              <h2 className="text-base font-semibold capitalize text-[#453748]">
                {monthLabel}
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => moveMonth(-1)}
                  aria-label="Mês anterior"
                  className="flex size-9 items-center justify-center rounded-lg border border-[#eee7ef] text-[#765b78] transition hover:bg-[#faf7fb]"
                >
                  <FaChevronLeft aria-hidden="true" className="text-xs" />
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1))}
                  className="h-9 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78] transition hover:bg-[#faf7fb]"
                >
                  Hoje
                </button>
                <button
                  type="button"
                  onClick={() => moveMonth(1)}
                  aria-label="Próximo mês"
                  className="flex size-9 items-center justify-center rounded-lg border border-[#eee7ef] text-[#765b78] transition hover:bg-[#faf7fb]"
                >
                  <FaChevronRight aria-hidden="true" className="text-xs" />
                </button>
              </div>
            </div>

            <div
              className="grid w-full border-b border-[#f0eaf1] bg-[#fcfafc]"
              style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}
            >
              {weekdays.map((weekday) => (
                <div
                  key={weekday}
                  className="min-w-0 border-r border-[#f0eaf1] py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-[#99899a] last:border-r-0"
                >
                  {weekday}
                </div>
              ))}
            </div>

            <div
              className="grid w-full"
              style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}
            >
              {calendarDays.map(({ date, outsideMonth }) => {
                const dateKey = toDateKey(date);
                const hasAppointments = appointments.some(
                  (appointment) => appointment.date === dateKey,
                );
                const isSelected = dateKey === selectedDate;
                const isToday = dateKey === toDateKey(today);

                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => selectDay(date)}
                    className={`h-12 w-full min-w-0 border-b border-r border-[#f3eef3] p-2 text-left transition sm:h-14 ${
                      isToday
                        ? "bg-[#3f2d43] text-white"
                        : outsideMonth
                          ? "bg-[#fcfbfc] text-[#b4a8b5] hover:bg-[#faf7fb]"
                          : isSelected
                            ? "bg-[#f7f1f8] text-[#603d63] ring-2 ring-inset ring-[#b79bb9] hover:bg-[#f2eaf3]"
                            : "bg-white text-[#665866] hover:bg-[#faf7fb]"
                    }`}
                    style={isToday ? { backgroundColor: "#332238", color: "#ffffff" } : undefined}
                  >
                    <div className="flex h-full items-start justify-between gap-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`flex size-7 items-center justify-center rounded-full text-xs font-semibold ${
                            isToday
                              ? "bg-white text-[#332238]"
                              : isSelected
                                ? "bg-[#eadfea] text-[#603d63]"
                                : ""
                          }`}
                        >
                          {date.getDate()}
                        </span>
                        {isToday && (
                          <span className="text-[10px] font-bold uppercase tracking-wide text-white">
                            Hoje
                          </span>
                        )}
                      </div>
                      {hasAppointments && (
                        <span
                          className="appointment-dot"
                          style={{
                            border: isToday
                              ? "2px solid #332238"
                              : "2px solid #ffffff",
                          }}
                          title="Há agendamentos neste dia"
                          aria-label="Há agendamentos neste dia"
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </article>

        </section>

        <section className="mt-6 overflow-hidden rounded-2xl border border-[#f0eaf1] bg-white shadow-[0_3px_14px_rgba(74,40,64,0.03)]">
          <div className="flex items-center justify-between border-b border-[#f0eaf1] px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-base font-semibold text-[#453748]">
                Agendamentos do dia
              </h2>
              <p className="mt-1 text-xs text-[#958896]">
                {(() => {
                  const [year, month, day] = selectedDate.split("-").map(Number);
                  return new Date(year, month - 1, day).toLocaleDateString(
                    "pt-BR",
                    { weekday: "long", day: "numeric", month: "long" },
                  );
                })()}
              </p>
            </div>
            <span className="rounded-full bg-[#f4eaf5] px-2.5 py-1 text-xs font-semibold text-[#765b78]">
              {selectedAppointments.length}
            </span>
          </div>

          <div className="divide-y divide-[#f3eef3]">
            {appointmentsLoading && (
              <div className="px-5 py-10 text-center text-sm text-[#958896]">
                Carregando agendamentos...
              </div>
            )}
            {selectedAppointments.map((appointment) => {
              const patient = getPatient(appointment.patientId);
              const isSoonAndUnconfirmed =
                appointment.reminderEnabled &&
                appointment.confirmationStatus === "pending" &&
                new Date(`${appointment.date}T${appointment.time}:00`).getTime() -
                  today.getTime() <=
                  12 * 60 * 60 * 1000 &&
                new Date(`${appointment.date}T${appointment.time}:00`).getTime() >
                  today.getTime();

              return (
                <article
                  key={appointment.id}
                  className="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6"
                >
                  <div className="w-16 shrink-0 text-center">
                    <p className="text-sm font-semibold text-[#4a3c4c]">
                      {appointment.time}
                    </p>
                  </div>
                  <span className="hidden h-10 w-px bg-[#eee7ef] sm:block" />
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#f3e5f0] text-xs font-semibold text-[#895f80]">
                    {patient?.initials || "PC"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#4a3c4c]">
                      {patient?.name || "Paciente"}
                    </p>
                    <p className="mt-1 truncate text-xs text-[#958896]">
                      {appointment.modality} · {appointment.notes}
                    </p>
                    {appointment.reminderEnabled && (
                      <span className="mt-1 inline-flex rounded-full bg-[#edf2fa] px-2 py-0.5 text-[11px] font-semibold text-[#6b7f9f]">
                        {appointment.reminderChannel} ·{" "}
                        {appointment.confirmationStatus === "confirmed"
                          ? "confirmado"
                          : appointment.confirmationStatus ===
                              "reschedule_requested"
                            ? "reagendamento solicitado"
                            : "aguardando confirmação"}
                      </span>
                    )}
                    {isSoonAndUnconfirmed && (
                      <span className="mt-1 inline-flex rounded-full bg-[#fff3e8] px-2 py-0.5 text-[11px] font-semibold text-[#a66f4c]">
                        Confirmação pendente
                      </span>
                    )}
                    {appointment.status !== "Agendado" && (
                      <span
                        className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          appointment.status === "Realizado"
                            ? "bg-[#edf5ef] text-[#63816a]"
                            : appointment.status === "Falta"
                              ? "bg-[#fbf0e4] text-[#9a744d]"
                              : "bg-[#f2eff2] text-[#837383]"
                        }`}
                      >
                        {appointment.status}
                      </span>
                    )}
                  </div>
                  <label>
                    <span className="sr-only">
                      Status do agendamento de {patient?.name || "paciente"}
                    </span>
                    <select
                      value={appointment.status || "Agendado"}
                      onChange={(event) =>
                        changeAppointmentStatus(
                          appointment,
                          event.target.value,
                        )
                      }
                      disabled={isSaving}
                      className="h-9 rounded-lg border border-[#eee7ef] bg-white px-2 text-xs font-semibold text-[#665866] outline-none disabled:opacity-60"
                    >
                      <option>Agendado</option>
                      <option>Realizado</option>
                      <option>Falta</option>
                      <option>Cancelado</option>
                    </select>
                  </label>
                  {appointment.status === "Agendado" && (
                    <button
                      type="button"
                      onClick={() =>
                        setOpenReminderId((current) =>
                          current === appointment.id ? null : appointment.id,
                        )
                      }
                      className="h-9 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78] hover:bg-[#faf7fb]"
                    >
                      {openReminderId === appointment.id
                        ? "Fechar lembretes"
                        : "Lembretes"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeAppointment(appointment.id)}
                    disabled={isSaving}
                    aria-label={`Excluir agendamento de ${patient?.name || "paciente"}`}
                    className="flex size-9 items-center justify-center rounded-lg text-[#a38da5] transition hover:bg-[#f8f2f9] hover:text-[#8a587f]"
                  >
                    <FaTrash aria-hidden="true" className="text-xs" />
                  </button>
                  {openReminderId === appointment.id && (
                    <ReminderPanel
                      appointment={appointment}
                      isSaving={isSaving}
                      onSave={updateReminderSettings}
                    />
                  )}
                </article>
              );
            })}

            {!appointmentsLoading && selectedAppointments.length === 0 && (
              <div className="px-5 py-10 text-center text-sm text-[#958896]">
                Nenhum agendamento para o dia selecionado.
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
