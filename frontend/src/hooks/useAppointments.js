import { useAuth } from "@clerk/react";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../lib/api";

export function useAppointments({ from, to } = {}) {
  const { getToken } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchAppointments = useCallback(() => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const suffix = params.toString();

    return apiRequest(
      `/appointments${suffix ? `?${params.toString()}` : ""}`,
      getToken,
    );
  }, [from, getToken, to]);

  useEffect(() => {
    let isActive = true;

    fetchAppointments()
      .then((data) => {
        if (isActive) {
          setAppointments(data);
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
  }, [fetchAppointments]);

  const createAppointment = async (appointment) => {
    setIsSaving(true);
    setError("");

    try {
      const created = await apiRequest("/appointments", getToken, {
        method: "POST",
        body: JSON.stringify(appointment),
      });
      setAppointments((current) =>
        [...current, created].sort(
          (first, second) =>
            first.date.localeCompare(second.date) ||
            first.time.localeCompare(second.time),
        ),
      );
      window.dispatchEvent(new Event("psych-alerts-refresh"));
      return created;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const deleteAppointment = async (appointmentId) => {
    setIsSaving(true);
    setError("");

    try {
      await apiRequest(`/appointments/${appointmentId}`, getToken, {
        method: "DELETE",
      });
      setAppointments((current) =>
        current.filter((appointment) => appointment.id !== appointmentId),
      );
      window.dispatchEvent(new Event("psych-alerts-refresh"));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const updateAppointmentStatus = async (appointmentId, status) => {
    setIsSaving(true);
    setError("");

    try {
      const completed = await apiRequest(
        `/appointments/${appointmentId}/status`,
        getToken,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        },
      );
      setAppointments((current) =>
        current.map((appointment) =>
          appointment.id === appointmentId ? completed : appointment,
        ),
      );
      window.dispatchEvent(new Event("psych-alerts-refresh"));
      return completed;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const updateReminderSettings = async (appointmentId, settings) => {
    setIsSaving(true);
    setError("");

    try {
      const updated = await apiRequest(
        `/appointments/${appointmentId}/reminders`,
        getToken,
        {
          method: "PATCH",
          body: JSON.stringify(settings),
        },
      );
      setAppointments((current) =>
        current.map((appointment) =>
          appointment.id === appointmentId ? updated : appointment,
        ),
      );
      window.dispatchEvent(new Event("psych-alerts-refresh"));
      return updated;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const reloadAppointments = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const data = await fetchAppointments();
      setAppointments(data);
      return data;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [fetchAppointments]);

  return {
    appointments,
    isLoading,
    isSaving,
    error,
    createAppointment,
    deleteAppointment,
    updateAppointmentStatus,
    updateReminderSettings,
    reloadAppointments,
  };
}
