import { useAuth } from "@clerk/react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../lib/api";

export default function AlertCenter({ isOpen, onClose }) {
  const { getToken } = useAuth();
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState("");
  const [seenAlerts, setSeenAlerts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("psych.seenAlerts") || "[]");
    } catch {
      return [];
    }
  });

  const loadAlerts = useCallback(async () => {
    try {
      const data = await apiRequest("/dashboard/alerts", getToken);
      setAlerts(data);
      window.dispatchEvent(
        new CustomEvent("psych-alerts-count", {
          detail: data.filter((alert) => !seenAlerts.includes(alert.id)).length,
        }),
      );
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }, [getToken, seenAlerts]);

  useEffect(() => {
    let isActive = true;
    const refresh = () => {
      if (isActive) loadAlerts();
    };
    refresh();
    const interval = window.setInterval(refresh, 45_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("psych-alerts-refresh", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      isActive = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("psych-alerts-refresh", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [loadAlerts]);

  const markSeen = (id) => {
    const next = id
      ? [...new Set([...seenAlerts, id])]
      : alerts.map((alert) => alert.id);
    setSeenAlerts(next);
    localStorage.setItem("psych.seenAlerts", JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent("psych-alerts-count", {
        detail: alerts.filter((alert) => !next.includes(alert.id)).length,
      }),
    );
  };

  if (!isOpen) return null;

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-30 bg-[#3e3141]/20"
        aria-label="Fechar central de alertas"
        onClick={onClose}
      />
      <aside className="fixed inset-y-0 right-0 z-40 w-full max-w-md overflow-y-auto border-l border-[#eadfed] bg-white p-5 shadow-[-12px_0_40px_rgba(74,40,64,0.12)] sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#453748]">
              Central de alertas
            </h2>
            <p className="mt-1 text-xs text-[#958896]">
              Confirmações, pendências e próximos passos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#eee7ef] px-3 py-2 text-xs font-semibold text-[#765b78]"
          >
            Fechar
          </button>
        </div>
        <button
          type="button"
          onClick={() => markSeen()}
          className="mt-4 text-xs font-semibold text-[#765b78]"
        >
          Marcar todos como vistos
        </button>
        {error && (
          <p role="alert" className="mt-4 text-sm text-[#9a574f]">
            {error}
          </p>
        )}
        <div className="mt-5 space-y-3">
          {alerts.map((alert) => (
            <button
              type="button"
              key={alert.id}
              onClick={() => {
                markSeen(alert.id);
                onClose();
                navigate(alert.path);
              }}
              className="block w-full rounded-xl border border-[#eee7ef] p-4 text-left transition hover:bg-[#faf7fb]"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-[#4a3c4c]">
                  {alert.title}
                </p>
                {!seenAlerts.includes(alert.id) && (
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-[#b86b88]" />
                )}
              </div>
              <p className="mt-1.5 text-xs leading-5 text-[#877b89]">
                {alert.message}
              </p>
            </button>
          ))}
          {!alerts.length && !error && (
            <p className="rounded-xl border border-dashed border-[#e6d9e8] p-6 text-center text-sm text-[#958896]">
              Nenhum alerta ou pendência no momento.
            </p>
          )}
        </div>
      </aside>
    </>
  );
}
