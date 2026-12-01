import { useEffect, useState } from "react";
import { FaClock, FaCircleCheck } from "react-icons/fa6";
import SessionFormFields from "../patients/SessionFormFields";
import {
  playAttendanceAlarm,
  primeAttendanceAlarm,
} from "../../lib/attendanceAlarm";

const ATTENDANCE_DURATION_MS = 50 * 60 * 1000;

function getStorageKey(appointmentId) {
  return `psych.attendance.${appointmentId}`;
}

function loadAttendance(appointment) {
  try {
    return JSON.parse(
      localStorage.getItem(getStorageKey(appointment.id)) || "null",
    );
  } catch {
    return null;
  }
}

function formatRemaining(milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function AttendancePanel({
  appointment,
  patient,
  isSaving,
  error,
  onFinish,
  onCancel,
}) {
  const savedAttendance = loadAttendance(appointment);
  const [startedAt] = useState(
    () => savedAttendance?.startedAt || new Date().toISOString(),
  );
  const [draft, setDraft] = useState(
    () =>
      savedAttendance?.draft || {
        dateValue: appointment.date,
        date: new Date(
          `${appointment.date}T12:00:00`,
        ).toLocaleDateString("pt-BR", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        time: appointment.time,
        type: appointment.modality,
        summary: "",
        interventions: "",
        observations: appointment.notes || "",
        plan: "",
      },
  );
  const [remaining, setRemaining] = useState(ATTENDANCE_DURATION_MS);
  const [alarmPlayed, setAlarmPlayed] = useState(
    Boolean(savedAttendance?.alarmPlayed),
  );

  useEffect(() => {
    const updateTimer = () => {
      const elapsed = Date.now() - new Date(startedAt).getTime();
      const nextRemaining = Math.max(0, ATTENDANCE_DURATION_MS - elapsed);
      setRemaining(nextRemaining);

      if (nextRemaining === 0) {
        setAlarmPlayed((current) => {
          if (!current) playAttendanceAlarm();
          return true;
        });
      }
    };

    updateTimer();
    const interval = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(interval);
  }, [startedAt]);

  useEffect(() => {
    localStorage.setItem(
      getStorageKey(appointment.id),
      JSON.stringify({ startedAt, draft, alarmPlayed }),
    );
  }, [alarmPlayed, appointment.id, draft, startedAt]);

  const finishAttendance = async () => {
    const completed = await onFinish(draft);
    if (completed) {
      localStorage.removeItem(getStorageKey(appointment.id));
    }
  };

  const cancelAttendance = () => {
    if (
      !window.confirm(
        "Cancelar este atendimento sem salvar? O rascunho atual será descartado e o agendamento continuará como Agendado.",
      )
    ) {
      return;
    }

    localStorage.removeItem(getStorageKey(appointment.id));
    onCancel();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#faf8fb]">
      <section
        className="min-h-screen w-full bg-white"
        onPointerDown={primeAttendanceAlarm}
        onKeyDown={primeAttendanceAlarm}
      >
        <header className="sticky top-0 z-10 flex flex-wrap items-start justify-between gap-4 border-b border-[#f0eaf1] bg-white/95 px-5 py-5 backdrop-blur sm:px-8 lg:px-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8c628f]">
              Atendimento em andamento
            </p>
            <h2 className="mt-2 text-xl font-semibold text-[#3e3141]">
              {patient?.name || "Paciente"}
            </h2>
            <p className="mt-1 text-xs text-[#958896]">
              {appointment.date.split("-").reverse().join("/")} às{" "}
              {appointment.time} · {appointment.modality}
            </p>
          </div>
          <div
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${
              remaining === 0
                ? "bg-[#fff1ed] text-[#9a574f]"
                : "bg-[#f4eaf5] text-[#684d6c]"
            }`}
          >
            <FaClock aria-hidden="true" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider">
                Tempo restante
              </p>
              <p className="mt-0.5 text-2xl font-semibold tabular-nums">
                {formatRemaining(remaining)}
              </p>
            </div>
          </div>
        </header>

        <div className="mx-auto w-full max-w-4xl px-5 py-6 sm:px-8 sm:py-8">
          <div className="mb-5 rounded-xl border border-[#e9ddeb] bg-[#faf7fb] px-4 py-3 text-xs leading-5 text-[#766579]">
            Registre a sessão enquanto ela acontece. Seu rascunho é mantido
            neste navegador até a finalização do atendimento.
          </div>

          <SessionFormFields draft={draft} onChange={setDraft} />

          {remaining === 0 && (
            <p
              role="status"
              className="mt-5 rounded-xl bg-[#fff3f0] px-4 py-3 text-sm font-medium text-[#9a574f]"
            >
              O tempo de 50 minutos terminou. Você pode concluir o registro
              quando desejar.
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="mt-5 rounded-xl bg-[#fff3f0] px-4 py-3 text-sm text-[#9a574f]"
            >
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-[#f0eaf1] pt-6">
            <button
              type="button"
              onClick={cancelAttendance}
              disabled={isSaving}
              className="h-11 rounded-xl border border-[#dfd2e1] px-5 text-sm font-semibold text-[#765b78] transition hover:bg-[#faf7fb] disabled:cursor-wait disabled:opacity-60"
            >
              Cancelar atendimento sem salvar
            </button>
            <button
              type="button"
              onClick={finishAttendance}
              disabled={isSaving}
              className="flex h-11 items-center gap-2 rounded-xl bg-[#684d6c] px-5 text-sm font-semibold text-white transition hover:bg-[#583e5c] disabled:cursor-wait disabled:opacity-60"
            >
              <FaCircleCheck aria-hidden="true" />
              {isSaving ? "Finalizando..." : "Salvar e finalizar atendimento"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
