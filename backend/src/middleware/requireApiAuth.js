import { getAuth } from "@clerk/express";

export function requireApiAuth(request, response, next) {
  const { userId } = getAuth(request);

  if (!userId) {
    return response.status(401).json({
      error: "Sessão inválida ou expirada.",
    });
  }

  return next();
}
