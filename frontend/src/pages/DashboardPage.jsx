import { useAuth, useUser } from "@clerk/react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePatients } from "../hooks/usePatients";
import { useAppointments } from "../hooks/useAppointments";
import { apiRequest } from "../lib/api";
import AttendancePanel from "../components/appointments/AttendancePanel";
import { primeAttendanceAlarm } from "../lib/attendanceAlarm";
import {
  FaArrowRight,
  FaArrowTrendUp,
  FaCalendarCheck,
  FaCalendarDays,
  FaCaretDown,
  FaCircleCheck,
  FaClock,
  FaEllipsis,
  FaPlus,
  FaPlay,
  FaUserGroup,
  FaWallet,
  FaXmark,
} from "react-icons/fa6";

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

function StatCard({
  icon: Icon,
  label,
  value,
  note,
  accent,
  onOpen,
  menu = [],
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <article
      onClick={onOpen}
      className={`relative rounded-2xl border border-[#f0eaf1] bg-white p-5 shadow-[0_3px_14px_rgba(74,40,64,0.03)] sm:p-6 ${
        onOpen
          ? "cursor-pointer transition hover:border-[#dfcfe1] hover:shadow-sm"
          : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`flex size-11 items-center justify-center rounded-xl ${accent}`}
        >
          <Icon aria-hidden="true" className="text-[17px]" />
        </span>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setMenuOpen((current) => !current);
          }}
          aria-label={`Mais opções: ${label}`}
          className="rounded-lg p-2 text-[#a99aaa] transition hover:bg-[#faf7fb] hover:text-[#604963]"
        >
          <FaEllipsis aria-hidden="true" />
        </button>
        {menuOpen && (
          <div
            className="absolute right-4 top-14 z-20 w-56 rounded-xl border border-[#eee7ef] bg-white p-1.5 shadow-[0_12px_32px_rgba(74,40,64,0.14)]"
            onClick={(event) => event.stopPropagation()}
          >
            {menu.map((item) => (
              <button
                type="button"
                key={item.label}
                onClick={() => {
                  setMenuOpen(false);
                  item.action();
                }}
                className="block w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-[#665866] hover:bg-[#faf7fb]"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="mt-5 text-sm font-medium text-[#877b89]">{label}</p>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <p className="text-3xl font-semibold tracking-tight text-[#3e3141]">
          {value}
        </p>
        <p className="mb-1 flex items-center gap-1 text-xs font-medium text-[#61836c]">
          <FaArrowTrendUp aria-hidden="true" />
          {note}
        </p>
      </div>
    </article>
  );
}

function Dashboard() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { getToken } = useAuth();
  const { patients, error: patientsError } = usePatients();
  const {
    appointments,
    isSaving: isSavingAppointment,
    error: appointmentsError,
    updateAppointmentStatus,
  } = useAppointments();
  const [finance, setFinance] = useState(null);
  const [activeAttendanceId, setActiveAttendanceId] = useState(
    loadActiveAttendanceId,
  );
  const [isSavingAttendance, setIsSavingAttendance] = useState(false);
  const [attendanceError, setAttendanceError] = useState("");
  const activeAttendance = appointments.find(
    (appointment) => appointment.id === activeAttendanceId,
  );
  useEffect(() => {
    let isActive = true;
    apiRequest("/finance", getToken)
      .then((data) => {
        if (isActive) setFinance(data);
      })
      .catch((requestError) => {
        console.error(
          "Não foi possível carregar os indicadores financeiros:",
          requestError,
        );
      });
    return () => {
      isActive = false;
    };
  }, [getToken]);
  const money = (value) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(Number(value || 0));
  const now = new Date();
  const activePatients = patients.filter(
    (patient) => patient.status === "Ativo",
  ).length;
  const todayKey = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
  const todayAppointments = appointments.filter(
    (appointment) =>
      appointment.date === todayKey && appointment.status === "Agendado",
  );
  const nextAppointment = [...appointments]
    .sort(
      (first, second) =>
        first.date.localeCompare(second.date) ||
        first.time.localeCompare(second.time),
    )
    .find(
      (appointment) =>
        appointment.status === "Agendado" &&
        new Date(`${appointment.date}T${appointment.time}:00`) >= now,
    );
  const nextAppointmentLabel = nextAppointment
    ? nextAppointment.date === todayKey
      ? "hoje"
      : new Date(`${nextAppointment.date}T12:00:00`).toLocaleDateString(
          "pt-BR",
          {
            day: "2-digit",
            month: "short",
          },
        )
    : "não agendado";
  const dashboardAppointments = todayAppointments.map((appointment) => {
    const patient = patients.find((item) => item.id === appointment.patientId);

    return {
      ...appointment,
      name: patient?.name || "Paciente",
      initials: patient?.initials || "PC",
      detail: appointment.notes,
      mode: appointment.modality,
      color: "bg-[#f3e5f0] text-[#895f80]",
    };
  });
  const weekStart = new Date(now);
  const weekdayOffset = (weekStart.getDay() + 6) % 7;
  weekStart.setDate(weekStart.getDate() - weekdayOffset);
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);
  const completedThisWeek = appointments.filter((appointment) => {
    const appointmentDate = new Date(`${appointment.date}T12:00:00`);
    return (
      appointment.status === "Realizado" &&
      appointmentDate >= weekStart &&
      appointmentDate <= weekEnd
    );
  });
  const previousWeekStart = new Date(weekStart);
  previousWeekStart.setDate(previousWeekStart.getDate() - 7);
  const previousWeekEnd = new Date(weekStart);
  previousWeekEnd.setMilliseconds(-1);
  const previousWeekTotal = appointments.filter((appointment) => {
    const appointmentDate = new Date(`${appointment.date}T12:00:00`);
    return (
      appointment.status === "Realizado" &&
      appointmentDate >= previousWeekStart &&
      appointmentDate <= previousWeekEnd
    );
  }).length;
  const maxDailyCount = Math.max(
    1,
    ...["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map(
      (_, dayIndex) =>
        completedThisWeek.filter((appointment) => {
          const date = new Date(`${appointment.date}T12:00:00`);
          return (date.getDay() + 6) % 7 === dayIndex;
        }).length,
    ),
  );
  const week = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map(
    (day, dayIndex) => {
      const count = completedThisWeek.filter((appointment) => {
        const date = new Date(`${appointment.date}T12:00:00`);
        return (date.getDay() + 6) % 7 === dayIndex;
      }).length;

      return {
        day,
        count,
        height: `${(count / maxDailyCount) * 100}%`,
        active: dayIndex === (now.getDay() + 6) % 7,
      };
    },
  );
  const attendanceChange =
    previousWeekTotal > 0
      ? Math.round(
          ((completedThisWeek.length - previousWeekTotal) / previousWeekTotal) *
            100,
        )
      : completedThisWeek.length > 0
        ? 100
        : 0;
  const attendedAppointments = appointments.filter(
    (appointment) => appointment.status === "Realizado",
  ).length;
  const missedAppointments = appointments.filter(
    (appointment) => appointment.status === "Falta",
  ).length;
  const attendanceRate =
    attendedAppointments + missedAppointments > 0
      ? Math.round(
          (attendedAppointments / (attendedAppointments + missedAppointments)) *
            100,
        )
      : null;
  const displayName =
    user?.firstName || user?.fullName?.split(" ")[0] || "profissional";
  const today = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const startAttendance = (appointment) => {
    primeAttendanceAlarm();
    localStorage.setItem(
      ACTIVE_ATTENDANCE_KEY,
      JSON.stringify({ appointmentId: appointment.id }),
    );
    setAttendanceError("");
    setActiveAttendanceId(appointment.id);
  };
  const cancelAppointment = async (appointment) => {
    if (
      !window.confirm(
        `Cancelar o atendimento de ${appointment.name} às ${appointment.time}?`,
      )
    ) {
      return;
    }
    await updateAppointmentStatus(appointment.id, "Cancelado");
  };
  const cancelActiveAttendance = () => {
    localStorage.removeItem(ACTIVE_ATTENDANCE_KEY);
    setAttendanceError("");
    setActiveAttendanceId("");
  };
  const finishAttendance = async (draft) => {
    if (!activeAttendance) return false;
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
      cancelActiveAttendance();
      return true;
    } catch (requestError) {
      setAttendanceError(requestError.message);
      return false;
    } finally {
      setIsSavingAttendance(false);
    }
  };

  return (
    <main className="h-screen min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-7 sm:px-8 sm:py-9 lg:px-11">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-medium text-[#938596]">{today}</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#3e3141] sm:text-[30px]">
              Olá, {displayName} <span aria-hidden="true">🌿</span>
            </h1>
            <p className="mt-1 text-sm text-[#877b89]">
              Aqui está um resumo do seu consultório.
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => navigate("/pacientes/novo")}
              className="flex h-11 items-center gap-2 rounded-xl bg-[#684d6c] px-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#583e5c] sm:px-4"
            >
              <FaPlus aria-hidden="true" className="text-xs" />
              <span className="hidden sm:inline">Novo paciente</span>
              <span className="sm:hidden">Novo</span>
            </button>
          </div>
        </header>
        {patientsError && (
          <div className="mb-6 rounded-xl border border-[#f0d8d3] bg-[#fff3f0] px-4 py-3.5 text-sm text-[#9a574f]">
            Não foi possível carregar os dados dos pacientes.
          </div>
        )}
        {appointmentsError && (
          <div className="mb-6 rounded-xl border border-[#f0d8d3] bg-[#fff3f0] px-4 py-3.5 text-sm text-[#9a574f]">
            Não foi possível carregar os agendamentos.
          </div>
        )}

        <section
          aria-label="Indicadores"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <StatCard
            icon={FaUserGroup}
            label="Pacientes ativos"
            value={activePatients}
            note="dados atualizados"
            accent="bg-[#f4eaf5] text-[#86598a]"
            onOpen={() => navigate("/pacientes")}
            menu={[
              {
                label: "Ver pacientes ativos",
                action: () => navigate("/pacientes"),
              },
              {
                label: "Novo paciente",
                action: () => navigate("/pacientes/novo"),
              },
            ]}
          />
          <StatCard
            icon={FaCalendarCheck}
            label="Atendimentos hoje"
            value={todayAppointments.length}
            note={todayAppointments.length ? "agendados" : "sem agenda"}
            accent="bg-[#eaf1fb] text-[#6480aa]"
            onOpen={() => navigate("/calendario")}
            menu={[
              {
                label: "Abrir agenda de hoje",
                action: () => navigate("/calendario"),
              },
              {
                label: "Novo agendamento",
                action: () => navigate("/calendario?novo=1"),
              },
            ]}
          />
          <StatCard
            icon={FaClock}
            label="Próximo atendimento"
            value={nextAppointment?.time || "—"}
            note={nextAppointmentLabel}
            accent="bg-[#fbf0e4] text-[#ad8050]"
            onOpen={() =>
              navigate(
                nextAppointment?.patientId
                  ? `/pacientes/${nextAppointment.patientId}`
                  : "/calendario",
              )
            }
            menu={[
              {
                label: "Abrir paciente",
                action: () =>
                  nextAppointment?.patientId &&
                  navigate(`/pacientes/${nextAppointment.patientId}`),
              },
              {
                label: "Abrir calendário",
                action: () => navigate("/calendario"),
              },
            ]}
          />
          <StatCard
            icon={FaCircleCheck}
            label="Taxa de presença"
            value={attendanceRate === null ? "—" : `${attendanceRate}%`}
            note={
              attendanceRate === null
                ? "sem histórico"
                : `${attendedAppointments} realizada${
                    attendedAppointments === 1 ? "" : "s"
                  }`
            }
            accent="bg-[#eaf3ec] text-[#63856c]"
            onOpen={() => navigate("/calendario")}
            menu={[
              {
                label: "Ver atendimentos",
                action: () => navigate("/calendario"),
              },
              {
                label: "Ver agenda semanal",
                action: () => navigate("/calendario"),
              },
            ]}
          />
        </section>
        <section
          aria-label="Indicadores financeiros"
          className="mt-4 grid gap-4 sm:grid-cols-3"
        >
          <StatCard
            icon={FaWallet}
            label="Recebido no mês"
            value={finance ? money(finance.received) : "—"}
            note="pagamentos"
            accent="bg-[#edf5ef] text-[#63856c]"
            onOpen={() => navigate("/financeiro")}
            menu={[
              {
                label: "Abrir financeiro",
                action: () => navigate("/financeiro"),
              },
              {
                label: "Ver recebimentos",
                action: () => navigate("/financeiro"),
              },
            ]}
          />
          <StatCard
            icon={FaWallet}
            label="Pagamentos pendentes"
            value={finance ? money(finance.pending) : "—"}
            note="em aberto"
            accent="bg-[#fbf0e4] text-[#ad8050]"
            onOpen={() => navigate("/financeiro")}
            menu={[
              {
                label: "Ver pagamentos pendentes",
                action: () => navigate("/financeiro"),
              },
              {
                label: "Abrir financeiro",
                action: () => navigate("/financeiro"),
              },
            ]}
          />
          <StatCard
            icon={FaArrowTrendUp}
            label="Previsão mensal"
            value={finance ? money(finance.forecast) : "—"}
            note="inclui agenda"
            accent="bg-[#edf2fa] text-[#6480aa]"
            onOpen={() => navigate("/financeiro")}
            menu={[
              {
                label: "Ver previsão mensal",
                action: () => navigate("/financeiro"),
              },
              { label: "Abrir agenda", action: () => navigate("/calendario") },
            ]}
          />
        </section>

        <section className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.9fr)]">
          <article className="rounded-2xl border border-[#f0eaf1] bg-white p-5 shadow-[0_3px_14px_rgba(74,40,64,0.03)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#453748]">
                  Agenda de hoje
                </h2>
                <p className="mt-1 text-sm text-[#958896]">
                  Seus próximos atendimentos
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/calendario")}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-[#765b78] transition hover:bg-[#faf6fb]"
              >
                Ver agenda
                <FaArrowRight aria-hidden="true" className="text-xs" />
              </button>
            </div>

            <div className="mt-5 divide-y divide-[#f3eef3]">
              {dashboardAppointments.length === 0 && (
                <p className="py-8 text-center text-sm text-[#958896]">
                  Nenhum atendimento agendado para hoje.
                </p>
              )}
              {dashboardAppointments.map((appointment, index) => (
                <div
                  className="flex flex-wrap items-center gap-3 py-4 first:pt-1 last:pb-1 sm:gap-4"
                  key={appointment.id}
                >
                  <span className="w-12 shrink-0 text-sm font-semibold tabular-nums text-[#655467]">
                    {appointment.time}
                  </span>
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${appointment.color}`}
                  >
                    {appointment.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#4a3c4c]">
                      {appointment.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#958896]">
                      {appointment.detail}
                    </p>
                  </div>
                  <span
                    className={`hidden rounded-full px-2.5 py-1 text-[11px] font-medium sm:inline-flex ${
                      appointment.mode === "Online"
                        ? "bg-[#edf2fa] text-[#6b7f9f]"
                        : "bg-[#f5eff5] text-[#806d83]"
                    }`}
                  >
                    {appointment.mode}
                  </span>
                  {index === 0 && (
                    <span className="hidden rounded-full bg-[#edf5ef] px-2.5 py-1 text-[11px] font-medium text-[#63816a] md:inline-flex">
                      Próximo
                    </span>
                  )}
                  <div className="flex w-full justify-end gap-2 sm:w-auto">
                    <button
                      type="button"
                      onClick={() => startAttendance(appointment)}
                      disabled={isSavingAppointment || Boolean(activeAttendance)}
                      className={`flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                        index === 0
                          ? "bg-[#684d6c] text-white hover:bg-[#583e5c]"
                          : "border border-[#ddd0df] bg-[#f9f5fa] text-[#684d6c] hover:bg-[#f4eaf5]"
                      }`}
                    >
                      <FaPlay aria-hidden="true" className="text-[10px]" />
                      {index === 0 ? "Iniciar próximo" : "Iniciar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => cancelAppointment(appointment)}
                      disabled={isSavingAppointment || Boolean(activeAttendance)}
                      aria-label={`Cancelar atendimento de ${appointment.name}`}
                      className="flex h-9 items-center gap-2 rounded-lg border border-[#efdccf] px-3 text-xs font-semibold text-[#9a674e] transition hover:bg-[#fff8f3] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <FaXmark aria-hidden="true" />
                      Cancelar
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between rounded-xl bg-[#faf7fb] px-4 py-3.5">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-lg bg-white text-[#927394] shadow-sm">
                  <FaCalendarDays aria-hidden="true" className="text-sm" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#59475c]">
                    {todayAppointments.length > 0
                      ? `${todayAppointments.length} atendimento${
                          todayAppointments.length === 1 ? "" : "s"
                        } hoje`
                      : "Nenhum atendimento agendado"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#968698]">
                    {todayAppointments.length > 0
                      ? `Último horário: ${todayAppointments.at(-1)?.time}`
                      : "Sua agenda está livre."}
                  </p>
                </div>
              </div>
              <FaCaretDown
                aria-hidden="true"
                className="text-sm text-[#98849a]"
              />
            </div>
          </article>

          <article className="rounded-2xl border border-[#f0eaf1] bg-white p-5 shadow-[0_3px_14px_rgba(74,40,64,0.03)] sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#453748]">
                  Atendimentos realizados
                </h2>
                <p className="mt-1 text-sm text-[#958896]">Volume semanal</p>
              </div>
              <button
                type="button"
                className="rounded-lg border border-[#f0eaf1] px-2.5 py-2 text-xs font-medium text-[#796d7b]"
              >
                Esta semana
              </button>
            </div>

            <div className="mt-6 flex items-end justify-between gap-2">
              {week.map(({ day, count, height, active }) => (
                <div
                  className="flex flex-1 flex-col items-center gap-2.5"
                  key={day}
                >
                  <div className="flex h-36 w-full items-end justify-center rounded-t-lg bg-[#fbf9fb]">
                    <div
                      className={`w-5/12 max-w-8 rounded-t-md transition-colors ${
                        active ? "bg-[#9e78a2]" : "bg-[#e6d9e8]"
                      }`}
                      style={{ height }}
                      title={`${day}: ${count} atendimento${count === 1 ? "" : "s"}`}
                    />
                  </div>
                  <span
                    className={`text-[11px] ${
                      active ? "font-semibold text-[#745679]" : "text-[#a092a2]"
                    }`}
                  >
                    {day}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-[#f3eef3] pt-4">
              <div>
                <p className="text-xs text-[#958896]">Total nesta semana</p>
                <p className="mt-1 text-xl font-semibold text-[#453748]">
                  {completedThisWeek.length}{" "}
                  <span className="text-xs font-medium text-[#958896]">
                    sessões
                  </span>
                </p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-[#edf5ef] px-2.5 py-1 text-xs font-semibold text-[#63816a]">
                <FaArrowTrendUp aria-hidden="true" />
                {attendanceChange > 0 ? "+" : ""}
                {attendanceChange}%
              </span>
            </div>
          </article>
        </section>

        <footer className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-[#eee7ef] py-5 text-xs text-[#a092a2]">
          <p>Psymple · Gestão com cuidado</p>
          <p>Dados do consultório</p>
        </footer>
      </div>
      {activeAttendance && (
        <AttendancePanel
          key={activeAttendance.id}
          appointment={activeAttendance}
          patient={patients.find(
            (patient) => patient.id === activeAttendance.patientId,
          )}
          isSaving={isSavingAttendance}
          error={attendanceError}
          onFinish={finishAttendance}
          onCancel={cancelActiveAttendance}
        />
      )}
    </main>
  );
}

export default Dashboard;
