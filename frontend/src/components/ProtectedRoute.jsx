import { useAuth } from "@clerk/react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAccount } from "../hooks/useAccount";

export default function ProtectedRoute() {
  const { isLoaded, isSignedIn } = useAuth();
  const location = useLocation();
  const { account, isLoading } = useAccount();

  if (!isLoaded || (isSignedIn && isLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf8fb]">
        <span
          aria-label="Carregando"
          className="size-8 animate-spin rounded-full border-2 border-[#e2d5e4] border-t-[#684d6c]"
        />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <Navigate
        to={`/entrar?redirect_url=${encodeURIComponent(
          `${location.pathname}${location.search}`,
        )}`}
        replace
      />
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf8fb]">
        <span
          aria-label="Carregando"
          className="size-8 animate-spin rounded-full border-2 border-[#e2d5e4] border-t-[#684d6c]"
        />
      </div>
    );
  }

  if (!account?.hasAccess) {
    if (account?.requiresLegalAcceptance) {
      return <Navigate to="/aceite-legal" replace />;
    }
    return <Navigate to="/assinatura" replace />;
  }

  return <Outlet context={{ account }} />;
}
