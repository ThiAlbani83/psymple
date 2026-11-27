import { useAuth } from "@clerk/react";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../lib/api";

export function usePatients() {
  const { getToken } = useAuth();
  const [patients, setPatients] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPatients = useCallback(
    () => apiRequest("/patients", getToken),
    [getToken],
  );

  const loadPatients = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const data = await fetchPatients();
      setPatients(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  }, [fetchPatients]);

  useEffect(() => {
    let isActive = true;

    fetchPatients()
      .then((data) => {
        if (isActive) {
          setPatients(data);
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
  }, [fetchPatients]);

  return { patients, isLoading, error, reload: loadPatients };
}
