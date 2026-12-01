import { useAuth } from "@clerk/react";
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { FaArrowRight, FaShieldHeart } from "react-icons/fa6";
import { apiRequest } from "../lib/api";
import { useAccount } from "../hooks/useAccount";
import logo from "../assets/logo.png";

export default function ConsentPage() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { account, isLoading } = useAccount();
  const navigate = useNavigate();
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  if (!isLoaded || (isSignedIn && isLoading)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8fb] text-sm text-[#958896]">
        Carregando...
      </main>
    );
  }

  if (!isSignedIn) return <Navigate to="/entrar" replace />;
  if (!account?.requiresLegalAcceptance) return <Navigate to="/" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    try {
      await apiRequest("/account/accept-legal", getToken, {
        method: "POST",
        body: JSON.stringify({
          acceptedTerms,
          acceptedPrivacy,
          marketingConsent,
        }),
      });
      navigate("/", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#faf8fb]">
      <header className="border-b border-[#eee7ef] bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center px-5 py-4 sm:px-8">
          <img src={logo} alt="Psymple" className="h-12 w-48 object-cover" />
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-5xl gap-8 px-5 py-10 sm:px-8 sm:py-16 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
        <section>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#f0e6f2] px-3 py-1 text-xs font-semibold text-[#765b78]">
            <FaShieldHeart aria-hidden="true" />
            Antes de começar
          </span>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-[#3e3141] sm:text-4xl">
            Seu cuidado começa com transparência.
          </h1>
          <p className="mt-4 text-sm leading-7 text-[#877b89]">
            Leia os documentos da plataforma e registre seu aceite. Seu período
            gratuito de sete dias começa somente depois desta etapa.
          </p>
          <div className="mt-7 rounded-2xl border border-[#e6d9e8] bg-white p-5">
            <p className="text-sm font-semibold text-[#59475c]">
              O que será registrado
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-5 text-[#877b89]">
              <li>Conta que realizou a adesão;</li>
              <li>Versões dos documentos aceitas;</li>
              <li>Data e hora do aceite;</li>
              <li>Origem da adesão e escolha de marketing.</li>
            </ul>
          </div>
        </section>

        <form
          onSubmit={submit}
          className="rounded-3xl border border-[#eadfed] bg-white p-6 shadow-[0_15px_45px_rgba(74,40,64,0.07)] sm:p-8"
        >
          <h2 className="text-xl font-semibold text-[#453748]">
            Adesão ao período gratuito
          </h2>
          <p className="mt-2 text-xs leading-5 text-[#958896]">
            Marque separadamente cada documento obrigatório.
          </p>

          <div className="mt-6 space-y-4">
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#eee7ef] p-4">
              <input
                type="checkbox"
                required
                checked={acceptedTerms}
                onChange={(event) => setAcceptedTerms(event.target.checked)}
                className="mt-1 size-4 accent-[#684d6c]"
              />
              <span className="text-sm leading-6 text-[#665866]">
                Li e aceito os{" "}
                <Link
                  to="/termos-de-uso"
                  target="_blank"
                  className="font-semibold text-[#765b78] underline underline-offset-2"
                >
                  Termos de Uso
                </Link>{" "}
                — versão {account.legalVersions.terms}.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#eee7ef] p-4">
              <input
                type="checkbox"
                required
                checked={acceptedPrivacy}
                onChange={(event) => setAcceptedPrivacy(event.target.checked)}
                className="mt-1 size-4 accent-[#684d6c]"
              />
              <span className="text-sm leading-6 text-[#665866]">
                Li e compreendi a{" "}
                <Link
                  to="/politica-de-privacidade"
                  target="_blank"
                  className="font-semibold text-[#765b78] underline underline-offset-2"
                >
                  Política de Privacidade
                </Link>{" "}
                — versão {account.legalVersions.privacy}.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-[#faf7fb] p-4">
              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(event) => setMarketingConsent(event.target.checked)}
                className="mt-1 size-4 accent-[#684d6c]"
              />
              <span className="text-sm leading-6 text-[#766579]">
                Desejo receber novidades e comunicações comerciais do Psymple.
                <span className="mt-1 block text-xs text-[#99899a]">
                  Opcional. Recusar não impede o período gratuito.
                </span>
              </span>
            </label>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-xl bg-[#fff3f0] px-4 py-3 text-sm text-[#9a574f]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={
              isSaving || !acceptedTerms || !acceptedPrivacy
            }
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#684d6c] text-sm font-semibold text-white transition hover:bg-[#583e5c] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? "Registrando aceite..." : "Aceitar e iniciar avaliação"}
            <FaArrowRight aria-hidden="true" className="text-xs" />
          </button>
          <p className="mt-3 text-center text-xs leading-5 text-[#99899a]">
            O aceite não realiza cobrança nem contrata um plano pago.
          </p>
        </form>
      </div>
    </main>
  );
}
