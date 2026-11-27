import { useAuth, useClerk, useUser } from "@clerk/react";
import { Link, Navigate } from "react-router-dom";
import {
  FaArrowLeft,
  FaCircleCheck,
  FaLock,
  FaShieldHeart,
} from "react-icons/fa6";
import { useAccount } from "../hooks/useAccount";
import logo from "../assets/logo.png";

const features = [
  "Gestão completa de pacientes",
  "Agenda e controle de agendamentos",
  "Prontuários e registro de sessões",
  "Indicadores do consultório",
  "Dados protegidos por profissional",
];

export default function SubscriptionPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const { user } = useUser();
  const { account, isLoading, error, reload } = useAccount();
  const isTrial = account?.planStatus === "trialing";
  const trialEndDate = account?.trialEndsAt
    ? new Date(account.trialEndsAt).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
      })
    : null;

  if (!isLoaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8fb] text-sm text-[#958896]">
        Carregando...
      </main>
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/entrar" replace />;
  }

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8fb] text-sm text-[#958896]">
        Carregando sua assinatura...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf8fb]">
      <header className="border-b border-[#eee7ef] bg-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <img src={logo} alt="Psych" className="h-12 w-48 object-cover" />
          {account?.hasAccess && (
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#765b78]"
            >
              <FaArrowLeft aria-hidden="true" className="text-xs" />
              Voltar ao consultório
            </Link>
          )}
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <section className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#f0e6f2] px-3 py-1 text-xs font-semibold text-[#765b78]">
            <FaShieldHeart aria-hidden="true" />
            Um cuidado de cada vez
          </span>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-[#3e3141] sm:text-4xl">
            {account?.hasAccess
              ? "Continue cuidando com tranquilidade"
              : "Continue usando o seu consultório digital"}
          </h1>
          <p className="mt-4 text-sm leading-6 text-[#877b89] sm:text-base">
            {isTrial
              ? `Você está no período gratuito. Restam ${account.daysRemaining} dia${account.daysRemaining === 1 ? "" : "s"} para escolher o plano, sem perder nenhum dado.`
              : "Ative sua assinatura para voltar a acessar pacientes, agenda, sessões e prontuários."}
          </p>
        </section>

        {account?.planStatus === "active" && (
          <div className="mx-auto mt-7 max-w-xl rounded-2xl border border-[#dceadd] bg-[#f1f8f2] px-5 py-4 text-center text-sm text-[#52745a]">
            Sua assinatura está ativa. Obrigado por fazer parte do Psych.
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mx-auto mt-7 max-w-xl rounded-xl bg-[#fff3f0] px-4 py-3 text-center text-sm text-[#9a574f]"
          >
            {error}
          </p>
        )}

        <section className="mx-auto mt-10 grid max-w-4xl gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <article className="rounded-3xl border-2 border-[#8c628f] bg-white p-7 shadow-[0_15px_45px_rgba(74,40,64,0.08)] sm:p-9">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8c628f]">
                  Plano profissional
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-[#3e3141]">
                  Psych Mensal
                </h2>
              </div>
              <span className="rounded-full bg-[#edf5ef] px-3 py-1 text-xs font-semibold text-[#63816a]">
                Tudo incluído
              </span>
            </div>

            <div className="mt-7 flex items-end gap-2">
              <span className="text-4xl font-semibold tracking-tight text-[#3e3141]">
                R$ —
              </span>
              <span className="pb-1 text-sm text-[#958896]">/ mês</span>
            </div>
            <p className="mt-2 text-xs text-[#99899a]">
              Preço será exibido após a configuração do checkout.
            </p>

            <ul className="mt-7 space-y-3">
              {features.map((feature) => (
                <li
                  key={feature}
                  className="flex items-center gap-3 text-sm text-[#665866]"
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#edf5ef] text-[#63816a]">
                    <FaCircleCheck aria-hidden="true" className="text-xs" />
                  </span>
                  {feature}
                </li>
              ))}
            </ul>

            <button
              type="button"
              disabled
              className="mt-8 h-12 w-full rounded-xl bg-[#684d6c] text-sm font-semibold text-white opacity-60"
            >
              Assinar plano profissional
            </button>
            <p className="mt-3 text-center text-xs leading-5 text-[#99899a]">
              Pagamento seguro. O checkout estará disponível em breve.
            </p>
          </article>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-[#f0eaf1] bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#99899a]">
                Sua conta
              </p>
              <p className="mt-2 break-all text-sm font-semibold text-[#453748]">
                {user?.primaryEmailAddress?.emailAddress || "Usuário"}
              </p>
              <div className="mt-5 border-t border-[#f3eef3] pt-4">
                <p className="text-xs text-[#958896]">Situação</p>
                <p className="mt-1 text-sm font-semibold text-[#665866]">
                  {isTrial
                    ? `${account.daysRemaining} dia${
                        account.daysRemaining === 1 ? "" : "s"
                      } de avaliação`
                    : account?.planStatus === "active"
                      ? "Assinatura ativa"
                      : "Assinatura necessária"}
                </p>
                {trialEndDate && isTrial && (
                  <p className="mt-1 text-xs text-[#99899a]">
                    Avaliação até {trialEndDate}.
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-2xl bg-[#f0eaf4] p-5">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-xl bg-white text-[#765b78]">
                  <FaLock aria-hidden="true" className="text-sm" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#59475c]">
                    Seus dados continuam seguros
                  </p>
                  <p className="mt-0.5 text-xs leading-5 text-[#877b89]">
                    O fim do trial não apaga pacientes, agenda ou prontuários.
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </section>

        <div className="mt-8 flex justify-center gap-5 text-sm font-semibold text-[#765b78]">
          <button type="button" onClick={reload}>
            Verificar assinatura
          </button>
          <button type="button" onClick={() => signOut({ redirectUrl: "/entrar" })}>
            Sair da conta
          </button>
        </div>
      </div>
    </main>
  );
}
