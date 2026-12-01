import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@clerk/react";
import {
  FaChevronDown,
  FaChevronLeft,
  FaChevronRight,
  FaPlay,
  FaPlus,
  FaTrash,
} from "react-icons/fa6";
import { useNavigate, useSearchParams } from "react-router-dom";
import { usePatients } from "../hooks/usePatients";
import { useAppointments } from "../hooks/useAppointments";
import ReminderPanel from "../components/appointments/ReminderPanel";
import ScheduleTools from "../components/appointments/ScheduleTools";
import AttendancePanel from "../components/appointments/AttendancePanel";
import { apiRequest } from "../lib/api";
import { primeAttendanceAlarm } from "../lib/attendanceAlarm";

const weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const ACTIVE_ATTENDANCE_KEY = "psych.activeAttendance";

function loadActiveAttendanceId() {
  try {
    return (
      JSON.parse(localStorage.getItem(ACTIVE_ATTENDANCE_KEY) || "null")
        ?.appointmentId || ""
    );
  } catch {
    localStorage.removeItem(ACTIVE_ATTENDANCE_KEY);
    return "";
  }
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function CalendarPage() {
  const navigate = useNavigate();
  const formRef = useRef(null);
  const { getToken } = useAuth();
  const [searchParams] = useSearchParams();
  const today = new Date();
  const { patients } = usePatients();
  const [visibleMonth, setVisibleMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedDate, setSelectedDate] = useState(toDateKey(today));
  const [showForm, setShowForm] = useState(searchParams.get("novo") === "1");
  const [patientId, setPatientId] = useState(
    searchParams.get("paciente") || "",
  );
  const [time, setTime] = useState("09:00");
  const requestedPatient = patients.find(
    (patient) => patient.id === patientId,
  );
  const [modality, setModality] = useState("");
  const effectiveModality =
    modality || requestedPatient?.modality || "Presencial";
  const [notes, setNotes] = useState("");
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [onlineMeetingUrl, setOnlineMeetingUrl] = useState("");
  const [openReminderId, setOpenReminderId] = useState(null);
  const [showScheduleTools, setShowScheduleTools] = useState(false);
  const [feeAmount, setFeeAmount] = useState("");
  const [cancellationCharge, setCancellationCharge] = useState("");
  const [packageId, setPackageId] = useState("");
  const [packages, setPackages] = useState([]);
  const [financeError, setFinanceError] = useState("");
  const [activeAttendanceId, setActiveAttendanceId] = useState(
    loadActiveAttendanceId,
  );
  const [isSavingAttendance, setIsSavingAttendance] = useState(false);
  const [attendanceError, setAttendanceError] = useState("");
  const {
    appointments,
    isLoading: appointmentsLoading,
    isSaving,
    error: appointmentsError,
    createAppointment,
    deleteAppointment,
    updateAppointmentStatus,
    updateReminderSettings,
    reloadAppointments,
  } = useAppointments();
  const activeAttendance = appointments.find(
    (appointment) => appointment.id === activeAttendanceId,
  );

  useEffect(() => {
    let isActive = true;
    const path = patientId
      ? `/finance/packages?patientId=${encodeURIComponent(patientId)}`
      : "/finance/packages";
    apiRequest(path, getToken)
      .then((data) => {
        if (isActive) {
          setPackages(data);
          setFinanceError("");
        }
      })
      .catch((requestError) => {
        if (isActive) setFinanceError(requestError.message);
      });
    return () => {
      isActive = false;
    };
  }, [getToken, patientId]);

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
      modality: effectiveModality,
      notes: notes.trim() || "Consulta psicológica",
      reminderEnabled,
      reminderChannel: "whatsapp",
      onlineMeetingUrl,
      feeAmount: Number(feeAmount || 0),
      cancellationCharge: Number(cancellationCharge || 0),
      packageId: packageId || null,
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
        aba: "prontuario",
        sessao: updated.sessionId,
      });
      navigate(`/pacientes/${appointment.patientId}?${search.toString()}`);
    }
  };

  const startAttendance = (appointment) => {
    primeAttendanceAlarm();
    localStorage.setItem(
      ACTIVE_ATTENDANCE_KEY,
      JSON.stringify({ appointmentId: appointment.id }),
    );
    setAttendanceError("");
    setActiveAttendanceId(appointment.id);
  };

  const finishAttendance = async (draft) => {
    setIsSavingAttendance(true);
    setAttendanceError("");

    try {
      const completed = await updateAppointmentStatus(
        activeAttendance.id,
        "Realizado",
      );
      if (!completed?.sessionId) {
        setAttendanceError(
          "Não foi possível preparar o prontuário deste atendimento.",
        );
        return false;
      }

      await apiRequest(
        `/patients/${activeAttendance.patientId}/sessions/${completed.sessionId}`,
        getToken,
        {
          method: "PATCH",
          body: JSON.stringify(draft),
        },
      );
      localStorage.removeItem(ACTIVE_ATTENDANCE_KEY);
      setActiveAttendanceId("");
      window.dispatchEvent(new Event("psych-alerts-refresh"));
      return true;
    } catch (requestError) {
      setAttendanceError(requestError.message);
      return false;
    } finally {
      setIsSavingAttendance(false);
    }
  };

  const cancelAttendance = () => {
    localStorage.removeItem(ACTIVE_ATTENDANCE_KEY);
    setAttendanceError("");
    setActiveAttendanceId("");
  };

  const toggleForm = () => {
    if (showForm) {
      setShowForm(false);
      return;
    }
    setShowForm(true);
    requestAnimationFrame(() => {
      const form = formRef.current;
      const container = form?.closest("main");
      if (form && container) {
        container.scrollTo({
          top: form.offsetTop - 20,
          behavior: "smooth",
        });
      }
    });
  };

  const monthLabel = visibleMonth.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });

  return (
    <main
      className="h-full min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
      style={{ scrollbarGutter: "stable" }}
    >
      <div className="mx-auto w-full max-w-[1440px] px-5 py-7 sm:px-8 sm:py-9 lg:px-11">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#3e3141] sm:text-[30px]">
              Agenda
            </h1>
            <p className="mt-1 text-sm text-[#877b89]">
              Organize horários e acompanhe os atendimentos.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleForm}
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
        {financeError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-[#f0d8d3] bg-[#fff3f0] px-4 py-3.5 text-sm text-[#9a574f]"
          >
            Não foi possível carregar os pacotes financeiros: {financeError}
          </div>
        )}

        {showForm && (
          <section
            ref={formRef}
            className="mb-6 scroll-mt-5 rounded-2xl border border-[#f0eaf1] bg-white p-5 shadow-[0_3px_14px_rgba(74,40,64,0.03)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f3eef3] pb-4">
              <div>
                <h2 className="text-base font-semibold text-[#453748]">
                  {showScheduleTools
                    ? "Agenda inteligente"
                    : "Novo agendamento"}
                </h2>
                <p className="mt-1 text-xs text-[#958896]">
                  {showScheduleTools
                    ? "Crie recorrências, bloqueios ou use a lista de espera."
                    : "Crie uma sessão simples para este horário."}
                </p>
              </div>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e6d9e8] bg-[#faf7fb] px-4 py-3 text-sm font-semibold text-[#765b78]">
                <input
                  type="checkbox"
                  checked={showScheduleTools}
                  onChange={(event) =>
                    setShowScheduleTools(event.target.checked)
                  }
                  className="size-4 accent-[#684d6c]"
                />
                Usar agenda inteligente
              </label>
            </div>

            {showScheduleTools ? (
              <ScheduleTools
                patients={patients}
                selectedDate={selectedDate}
                selectedTime={time}
                onChanged={reloadAppointments}
              />
            ) : (
              <form onSubmit={handleCreateAppointment}>
            <div className="mt-5 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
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
                  onChange={(event) => {
                    setPatientId(event.target.value);
                    setPackageId("");
                  }}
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
                  value={effectiveModality}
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
              <label className="text-sm font-medium text-[#665866]">
                Valor da sessão
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  disabled={Boolean(packageId)}
                  value={packageId ? "0" : feeAmount}
                  onChange={(event) => setFeeAmount(event.target.value)}
                  placeholder="R$ 0,00"
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3.5 text-sm outline-none disabled:bg-[#f5f2f5]"
                />
              </label>
              <label className="text-sm font-medium text-[#665866]">
                Cobrar cancelamento
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={cancellationCharge}
                  onChange={(event) => setCancellationCharge(event.target.value)}
                  placeholder="R$ 0,00"
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3.5 text-sm outline-none"
                />
              </label>
              <label className="text-sm font-medium text-[#665866]">
                Pacote
                <select
                  value={packageId}
                  onChange={(event) => setPackageId(event.target.value)}
                  disabled={!patientId || packages.length === 0}
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3 text-sm"
                >
                  <option value="">Sessão avulsa</option>
                  {packages.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.sessionsTotal - item.sessionsUsed} restantes)
                      </option>
                    ))}
                </select>
                {patientId && packages.length === 0 && (
                  <span className="mt-1.5 block text-[11px] text-[#99899a]">
                    Este paciente não possui pacote ativo.
                  </span>
                )}
              </label>
              <label className="flex min-h-11 items-center gap-3 rounded-xl border border-[#eee7ef] px-3.5 text-sm font-medium text-[#665866] md:mt-6">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(event) => setReminderEnabled(event.target.checked)}
                  className="size-4 accent-[#684d6c]"
                />
                Lembretes automáticos
              </label>
              <p className="flex min-h-11 items-center rounded-xl bg-[#eef8f0] px-3.5 text-sm font-medium text-[#477451] md:mt-6">
                Envio assistido pelo WhatsApp
              </p>
              {effectiveModality === "Online" && (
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
          </section>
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
              const isBlock = appointment.kind === "block";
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
                    {isBlock ? "BL" : patient?.initials || "PC"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#4a3c4c]">
                      {isBlock ? appointment.title : patient?.name || "Paciente"}
                    </p>
                    <p className="mt-1 truncate text-xs text-[#958896]">
                      {isBlock
                        ? appointment.notes || "Horário indisponível"
                        : `${appointment.modality} · ${appointment.notes}`}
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
                  {!isBlock && appointment.status !== "Realizado" && (
                    <label className="relative">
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
                        className={`h-10 appearance-none rounded-xl border py-0 pl-3.5 pr-9 text-xs font-semibold outline-none transition focus:ring-4 disabled:cursor-wait disabled:opacity-60 ${
                          appointment.status === "Falta"
                            ? "border-[#efdcc9] bg-[#fff8ef] text-[#94683f] focus:border-[#d8ae80] focus:ring-[#fbf0e4]"
                            : appointment.status === "Cancelado"
                              ? "border-[#e7dfe8] bg-[#f8f5f8] text-[#766879] focus:border-[#cbbdcd] focus:ring-[#f2eff2]"
                              : "border-[#ddd0df] bg-[#f9f5fa] text-[#684d6c] focus:border-[#b99cbd] focus:ring-[#f4eaf5]"
                        }`}
                      >
                        <option>Agendado</option>
                        <option>Falta</option>
                        <option>Cancelado</option>
                      </select>
                      <FaChevronDown
                        aria-hidden="true"
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-[#8c728f]"
                      />
                    </label>
                  )}
                  {!isBlock && appointment.status === "Agendado" && (
                    <button
                      type="button"
                      onClick={() => startAttendance(appointment)}
                      disabled={isSaving || Boolean(activeAttendance)}
                      className="flex h-9 items-center gap-2 rounded-lg bg-[#684d6c] px-3 text-xs font-semibold text-white transition hover:bg-[#583e5c] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <FaPlay aria-hidden="true" className="text-[10px]" />
                      Iniciar atendimento
                    </button>
                  )}
                  {!isBlock && appointment.status === "Agendado" && (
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
                  {!isBlock && openReminderId === appointment.id && (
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
      {activeAttendance && (
        <AttendancePanel
          key={activeAttendance.id}
          appointment={activeAttendance}
          patient={getPatient(activeAttendance.patientId)}
          isSaving={isSavingAttendance}
          error={attendanceError}
          onFinish={finishAttendance}
          onCancel={cancelAttendance}
        />
      )}
    </main>
  );
}
