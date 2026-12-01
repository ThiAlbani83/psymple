import { useAuth } from "@clerk/react";
import { useEffect, useState } from "react";
import { Navigate, useParams, useSearchParams } from "react-router-dom";
import { apiRequest } from "../lib/api";
import { usePatientSessions } from "../hooks/usePatientSessions";
import PatientHeader from "../components/patients/PatientHeader";
import SessionList from "../components/patients/SessionList";
import PatientSidebar from "../components/patients/PatientSidebar";
import EditPatientForm from "../components/patients/EditPatientForm";
import ClinicalJourney from "../components/patients/ClinicalJourney";
import Anamnesis from "../components/patients/Anamnesis";
import PatientAttachments from "../components/patients/PatientAttachments";
import ClinicalDocuments from "../components/patients/ClinicalDocuments";
import PatientContracts from "../components/patients/PatientContracts";

function PatientDetailsPage() {
  const { patientId } = useParams();
  const [searchParams] = useSearchParams();
  const { getToken } = useAuth();
  const [activeTab, setActiveTab] = useState(
    ["sessoes", "prontuario"].includes(searchParams.get("aba"))
      ? "prontuario"
      : "jornada",
  );
  const [patient, setPatient] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [isSavingPatient, setIsSavingPatient] = useState(false);
  const [patientSaveError, setPatientSaveError] = useState("");
  const sessionState = usePatientSessions(
    patient,
    patientId,
    searchParams.get("sessao") || "",
  );

  const savePatient = async (payload) => {
    setIsSavingPatient(true);
    setPatientSaveError("");

    try {
      const updatedPatient = await apiRequest(`/patients/${patientId}`, getToken, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setPatient((current) => ({ ...current, ...updatedPatient }));
      setActiveTab("jornada");
    } catch (requestError) {
      setPatientSaveError(requestError.message);
    } finally {
      setIsSavingPatient(false);
    }
  };

  useEffect(() => {
    let isActive = true;

    apiRequest(`/patients/${patientId}`, getToken)
      .then((data) => {
        if (isActive) {
          setPatient(data);
        }
      })
      .catch((requestError) => {
        if (isActive) {
          if (requestError.message === "Paciente não encontrado.") {
            setNotFound(true);
          } else {
            setError(requestError.message);
          }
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
  }, [getToken, patientId]);

  if (isLoading) {
    return (
      <main className="flex h-screen flex-1 items-center justify-center text-sm text-[#958896]">
        Carregando paciente...
      </main>
    );
  }

  if (notFound || !patient) {
    if (error) {
      return (
        <main className="flex h-screen flex-1 items-center justify-center p-6 text-sm text-[#9a574f]">
          <p>{error}</p>
        </main>
      );
    }

    return <Navigate to="/pacientes" replace />;
  }

  return (
    <main className="h-screen min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-7 sm:px-8 sm:py-9 lg:px-11">
        <PatientHeader
          patient={patient}
          onStatusChange={(updated) =>
            setPatient((current) => ({ ...current, ...updated }))
          }
        />

        <section className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.65fr)]">
          <article className="overflow-hidden rounded-2xl border border-[#f0eaf1] bg-white shadow-[0_3px_14px_rgba(74,40,64,0.03)]">
            <div className="flex gap-1 overflow-x-auto border-b border-[#f0eaf1] px-4 pt-3 sm:px-6">
              {[
                ["jornada", "Jornada clínica"],
                ["prontuario", "Prontuário"],
                ["anamnese", "Anamnese"],
                ["anexos", "Anexos"],
                ["documentos", "Documentos"],
                ["contratos", "Contrato"],
                ["dados", "Dados cadastrais"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`border-b-2 px-3 py-3 text-sm font-semibold transition ${
                    activeTab === id
                      ? "border-[#8c628f] text-[#603d63]"
                      : "border-transparent text-[#958896] hover:text-[#603d63]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeTab === "jornada" ? (
              <ClinicalJourney patientId={patientId} />
            ) : activeTab === "prontuario" ? (
              <SessionList {...sessionState} />
            ) : activeTab === "anamnese" ? (
              <Anamnesis patientId={patientId} />
            ) : activeTab === "anexos" ? (
              <PatientAttachments patientId={patientId} />
            ) : activeTab === "documentos" ? (
              <ClinicalDocuments patient={patient} patientId={patientId} />
            ) : activeTab === "contratos" ? (
              <PatientContracts patient={patient} patientId={patientId} />
            ) : (
              <EditPatientForm
                patient={patient}
                isSaving={isSavingPatient}
                error={patientSaveError}
                onCancel={() => setActiveTab("jornada")}
                onSave={savePatient}
              />
            )}
          </article>

          <PatientSidebar
            patient={patient}
            sessionCount={sessionState.sessions.length}
            onEdit={() => setActiveTab("dados")}
          />
        </section>
      </div>
    </main>
  );
}

export default function PatientDetailsRoute() {
  const { patientId } = useParams();
  return <PatientDetailsPage key={patientId} />;
}
