import { Link } from "react-router-dom";
import { FaArrowLeft, FaCalendarDays } from "react-icons/fa6";

export default function PatientHeader({ patient }) {
  return (
    <>
      <Link
        to="/pacientes"
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-[#765b78] transition hover:text-[#4c354e]"
      >
        <FaArrowLeft aria-hidden="true" className="text-xs" />
        Voltar para pacientes
      </Link>

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[#f3e5f0] text-base font-semibold text-[#895f80]">
            {patient.initials}
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#3e3141] sm:text-[30px]">
              {patient.name}
            </h1>
            <p className="mt-1 text-sm text-[#877b89]">
              {patient.age} anos · {patient.modality} · paciente{" "}
              {patient.status.toLowerCase()}
            </p>
          </div>
        </div>
        <Link
          to={`/calendario?novo=1&paciente=${patient.id}`}
          className="flex h-11 items-center gap-2 rounded-xl border border-[#eee7ef] bg-white px-4 text-sm font-semibold text-[#765b78] transition hover:bg-[#faf7fb]"
        >
          <FaCalendarDays aria-hidden="true" className="text-xs" />
          Agendar sessão
        </Link>
      </header>
    </>
  );
}
