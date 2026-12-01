import { Link } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { useState } from "react";
import {
  FaBoxArchive,
  FaArrowLeft,
  FaCalendarDays,
  FaPrint,
  FaRotate,
} from "react-icons/fa6";
import { apiRequest } from "../../lib/api";
import { printPatientRecord } from "../../utils/printPatientRecord";

export default function PatientHeader({ patient, onStatusChange }) {
  const { getToken } = useAuth();
  const [isUpdating, setIsUpdating] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [error, setError] = useState("");
  const isArchived = patient.status === "Inativo";

  const printRecord = async () => {
    setIsPrinting(true);
    setError("");
    try {
      await printPatientRecord(patient, getToken);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsPrinting(false);
    }
  };

  const toggleArchive = async () => {
    const shouldReactivate = isArchived;
    if (
      !shouldReactivate &&
      !window.confirm(
        `Arquivar ${patient.name}?\n\nAgenda, sessões, anamnese e histórico serão preservados.`,
      )
    ) {
      return;
    }
    setIsUpdating(true);
    setError("");
    try {
      const updated = await apiRequest(`/patients/${patient.id}/archive`, getToken, {
        method: "PATCH",
        body: JSON.stringify({ archived: !shouldReactivate }),
      });
      onStatusChange(updated);
      window.dispatchEvent(new Event("psych-alerts-refresh"));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsUpdating(false);
    }
  };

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
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={printRecord}
            disabled={isPrinting}
            className="flex h-11 items-center gap-2 rounded-xl border border-[#eee7ef] bg-white px-4 text-sm font-semibold text-[#765b78] transition hover:bg-[#faf7fb] disabled:opacity-60"
          >
            <FaPrint aria-hidden="true" className="text-xs" />
            {isPrinting ? "Preparando..." : "Imprimir prontuário"}
          </button>
          {!isArchived && (
            <Link
              to={`/calendario?novo=1&paciente=${patient.id}`}
              className="flex h-11 items-center gap-2 rounded-xl border border-[#eee7ef] bg-white px-4 text-sm font-semibold text-[#765b78] transition hover:bg-[#faf7fb]"
            >
              <FaCalendarDays aria-hidden="true" className="text-xs" />
              Agendar sessão
            </Link>
          )}
          <button
            type="button"
            onClick={toggleArchive}
            disabled={isUpdating}
            className={`flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:opacity-60 ${
              isArchived
                ? "bg-[#684d6c] text-white hover:bg-[#583e5c]"
                : "border border-[#e3d7e5] bg-white text-[#765b78] hover:bg-[#faf7fb]"
            }`}
          >
            {isArchived ? (
              <FaRotate aria-hidden="true" className="text-xs" />
            ) : (
              <FaBoxArchive aria-hidden="true" className="text-xs" />
            )}
            {isUpdating
              ? "Atualizando..."
              : isArchived
                ? "Reativar paciente"
                : "Arquivar paciente"}
          </button>
        </div>
      </header>
      {error && (
        <p role="alert" className="mt-3 text-sm text-[#9a574f]">
          {error}
        </p>
      )}
      {isArchived && (
        <p className="mt-4 rounded-xl border border-[#e4dfe5] bg-[#f7f4f7] px-4 py-3 text-sm text-[#766579]">
          Paciente arquivado. Todos os dados e históricos foram preservados.
        </p>
      )}
    </>
  );
}
