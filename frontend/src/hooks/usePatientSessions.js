import { useAuth } from "@clerk/react";
import { useCallback, useEffect, useState } from "react";
import { formatSessionDate } from "../utils/formatSessionDate";
import { apiRequest } from "../lib/api";

export function usePatientSessions(patient, patientId, requestedSessionId = "") {
  const { getToken } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [sessionDraft, setSessionDraft] = useState(null);
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchSessions = useCallback(
    () => apiRequest(`/patients/${patientId}/sessions`, getToken),
    [getToken, patientId],
  );

  useEffect(() => {
    let isActive = true;

    fetchSessions()
      .then((data) => {
        if (isActive) {
          setSessions(data);
          const requestedSession = data.find(
            (session) => session.id === requestedSessionId,
          );
          if (requestedSession) {
            setIsCreatingSession(false);
            setEditingSessionId(requestedSession.id);
            setSessionDraft({ ...requestedSession });
          }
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
  }, [fetchSessions, requestedSessionId]);

  const startEditingSession = (session) => {
    setIsCreatingSession(false);
    setEditingSessionId(session.id);
    setSessionDraft({ ...session });
    setError("");
  };

  const cancelSessionEdit = () => {
    setEditingSessionId(null);
    setSessionDraft(null);
  };

  const saveSession = async () => {
    setIsSaving(true);
    setError("");

    try {
      const saved = await apiRequest(
        `/patients/${patientId}/sessions/${editingSessionId}`,
        getToken,
        {
          method: "PATCH",
          body: JSON.stringify(sessionDraft),
        },
      );
      setSessions((currentSessions) =>
        currentSessions.map((session) =>
          session.id === editingSessionId ? saved : session,
        ),
      );
      cancelSessionEdit();
      window.dispatchEvent(new Event("psych-alerts-refresh"));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const startNewSession = () => {
    const now = new Date();
    const dateValue = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");

    setEditingSessionId(null);
    setSessionDraft({
      date: formatSessionDate(dateValue),
      dateValue,
      time: now.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      type: patient.modality,
      summary: "",
      interventions: "",
      observations: "",
      plan: "",
    });
    setIsCreatingSession(true);
    setError("");
  };

  const cancelNewSession = () => {
    setIsCreatingSession(false);
    setSessionDraft(null);
  };

  const saveNewSession = async () => {
    setIsSaving(true);
    setError("");

    try {
      const saved = await apiRequest(`/patients/${patientId}/sessions`, getToken, {
        method: "POST",
        body: JSON.stringify(sessionDraft),
      });
      setSessions((currentSessions) => [saved, ...currentSessions]);
      cancelNewSession();
      window.dispatchEvent(new Event("psych-alerts-refresh"));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  return {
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
  };
}
