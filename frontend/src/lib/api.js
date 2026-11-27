export async function apiRequest(path, getToken, options = {}) {
  const token = await getToken();

  if (!token) {
    throw new Error("Sua sessão expirou. Entre novamente.");
  }

  const response = await fetch(
    `${import.meta.env.VITE_API_URL || "http://localhost:3001"}/api${path}`,
    {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 402 && window.location.pathname !== "/assinatura") {
      window.location.assign("/assinatura");
    }

    throw new Error(data?.error || "Não foi possível concluir a solicitação.");
  }

  return data;
}
