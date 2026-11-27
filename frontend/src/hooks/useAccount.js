import { useAuth } from "@clerk/react";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../lib/api";

export function useAccount() {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const [account, setAccount] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAccount = useCallback(async () => {
    if (!isLoaded || !isSignedIn) return null;

    setIsLoading(true);
    setError("");

    try {
      const data = await apiRequest("/account", getToken);
      setAccount(data);
      return data;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [getToken, isLoaded, isSignedIn]);

  useEffect(() => {
    if (!isLoaded) return undefined;
    if (!isSignedIn) return undefined;

    let isActive = true;

    apiRequest("/account", getToken)
      .then((data) => {
        if (isActive) {
          setAccount(data);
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
  }, [getToken, isLoaded, isSignedIn]);

  return { account, isLoading, error, reload: loadAccount };
}
