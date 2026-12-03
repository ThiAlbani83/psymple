import { useState } from "react";
import { useAuth, useClerk, useUser } from "@clerk/react";
import { Link, Navigate } from "react-router-dom";
import {
  FaArrowLeft,
  FaCircleCheck,
  FaLock,
  FaShieldHeart,
} from "react-icons/fa6";
import { useAccount } from "../hooks/useAccount";
import { apiRequestFile } from "../lib/api";
import logo from "../assets/logo.png";

const features = [
  "Gestão completa de pacientes",
  "Agenda e controle de agendamentos",
  "Prontuário e registros clínicos",
  "Indicadores do consultório",
  "Dados protegidos por profissional",
];

const plans = [
  {
    name: "Mensal",
    description: "Mais flexibilidade para começar",
    price: "R$ 69,90",
    period: "por mês",
    billing: "Cobrança mensal",
  },
  {
    name: "Trimestral",
    description: "Organize seu consultório por mais tempo",
    price: "R$ 189,00",
    period: "a cada 3 meses",
    billing: "Equivale a R$ 63,00 por mês",
    discount: "Economize 10%",
  },
  {
    name: "Semestral",
    description: "O melhor custo-benefício para sua rotina",
    price: "R$ 348,00",
    period: "a cada 6 meses",
    billing: "Equivale a R$ 58,00 por mês",
    discount: "Economize 17%",
    featured: true,
  },
];

export default function SubscriptionPage() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { signOut } = useClerk();
  const { user } = useUser();
  const { account, isLoading, error, reload } = useAccount();
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [exported, setExported] = useState(false);
  const isTrial = account?.planStatus === "trialing";
  const hasUnlimitedTrial = account?.isUnlimitedTrial === true;
  const trialEndDate = account?.trialEndsAt && !hasUnlimitedTrial
    ? new Date(account.trialEndsAt).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
      })
    : null;

  const exportData = async () => {
    const confirmed = window.confirm(
      "A exportação contém dados pessoais e dados de saúde. Baixar agora em um dispositivo seguro?",
    );
    if (!confirmed) return;

    setIsExporting(true);
    setExportError("");
    setExported(false);
    try {
      const { blob, filename } = await apiRequestFile(
        "/account/export",
        getToken,
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setExported(true);
    } catch (requestError) {
      setExportError(requestError.message);
    } finally {
      setIsExporting(false);
    }
  };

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

  if (account?.requiresLegalAcceptance) {
    return <Navigate to="/aceite-legal" replace />;
  }

  return (
    <main className="h-dvh w-full overflow-y-auto overscroll-contain bg-[#faf8fb]">
      <header className="border-b border-[#eee7ef] bg-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <img src={logo} alt="Psymple" className="h-12 w-48 object-cover" />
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
            {hasUnlimitedTrial
              ? "Sua conta possui acesso de avaliação sem prazo de expiração."
              : isTrial
              ? `Você está no período gratuito. Restam ${account.daysRemaining} dia${account.daysRemaining === 1 ? "" : "s"} para escolher o plano, sem perder nenhum dado.`
              : "Ative sua assinatura para voltar a acessar pacientes, agenda, sessões e prontuários."}
          </p>
        </section>

        {account?.planStatus === "active" && (
          <div className="mx-auto mt-7 max-w-xl rounded-2xl border border-[#dceadd] bg-[#f1f8f2] px-5 py-4 text-center text-sm text-[#52745a]">
            Sua assinatura está ativa. Obrigado por fazer parte do Psymple.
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

        <section className="mx-auto mt-10 max-w-6xl">
          <div className="grid items-stretch gap-5 lg:grid-cols-3">
            {plans.map((plan) => (
              <article
                key={plan.name}
                className={`relative flex flex-col rounded-3xl bg-white p-7 shadow-[0_15px_45px_rgba(74,40,64,0.08)] sm:p-8 ${
                  plan.featured
                    ? "border-2 border-[#8c628f] lg:-translate-y-2"
                    : "border border-[#e8dfea]"
                }`}
              >
                {plan.featured && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#765b78] px-4 py-1 text-xs font-semibold text-white">
                    Melhor custo-benefício
                  </span>
                )}

                <div className="flex min-h-20 items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8c628f]">
                      Plano profissional
                    </p>
                    <h2 className="mt-2 text-2xl font-semibold text-[#3e3141]">
                      {plan.name}
                    </h2>
                    <p className="mt-1 text-sm leading-5 text-[#958896]">
                      {plan.description}
                    </p>
                  </div>
                  {plan.discount && (
                    <span className="whitespace-nowrap rounded-full bg-[#edf5ef] px-3 py-1 text-xs font-semibold text-[#63816a]">
                      {plan.discount}
                    </span>
                  )}
                </div>

                <div className="mt-7">
                  <p className="text-4xl font-semibold tracking-tight text-[#3e3141]">
                    {plan.price}
                  </p>
                  <p className="mt-1 text-sm text-[#958896]">{plan.period}</p>
                  <p className="mt-2 text-xs font-medium text-[#765b78]">
                    {plan.billing}
                  </p>
                </div>

                <div className="my-6 h-px bg-[#eee7ef]" />

                <ul className="space-y-3">
                  {features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-3 text-sm leading-5 text-[#665866]"
                    >
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#edf5ef] text-[#63816a]">
                        <FaCircleCheck
                          aria-hidden="true"
                          className="text-[10px]"
                        />
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-8">
                  <button
                    type="button"
                    disabled
                    className={`h-12 w-full rounded-xl text-sm font-semibold text-white opacity-60 ${
                      plan.featured ? "bg-[#684d6c]" : "bg-[#806783]"
                    }`}
                  >
                    Assinar {plan.name}
                  </button>
                  <p className="mt-3 text-center text-xs leading-5 text-[#99899a]">
                    Checkout disponível em breve.
                  </p>
                </div>
              </article>
            ))}
          </div>

          <aside className="mx-auto mt-7 grid max-w-3xl gap-5 md:grid-cols-2">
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
                  {hasUnlimitedTrial
                    ? "Avaliação sem prazo"
                    : isTrial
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

        <section className="mx-auto mt-7 max-w-3xl rounded-2xl border border-[#eadfed] bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#453748]">
                Exportar seus dados
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#877b89]">
                Baixe pacientes, prontuários, anexos, documentos, agenda,
                financeiro e configurações da conta em um arquivo JSON. A
                exportação continua disponível depois do fim da assinatura.
              </p>
              <p className="mt-2 text-xs leading-5 text-[#9a574f]">
                O arquivo pode conter dados clínicos. Use um dispositivo seguro,
                não o compartilhe por canais não protegidos e elimine cópias
                desnecessárias.
              </p>
            </div>
            <button
              type="button"
              onClick={exportData}
              disabled={isExporting}
              className="shrink-0 rounded-xl border border-[#765b78] px-4 py-3 text-sm font-semibold text-[#765b78] disabled:cursor-wait disabled:opacity-60"
            >
              {isExporting ? "Gerando arquivo..." : "Baixar meus dados"}
            </button>
          </div>
          {exportError && (
            <p role="alert" className="mt-4 text-sm text-[#9a574f]">
              {exportError}
            </p>
          )}
          {exported && (
            <p role="status" className="mt-4 text-sm text-[#52745a]">
              Exportação concluída. Verifique a pasta de downloads.
            </p>
          )}
          <p className="mt-4 border-t border-[#f0eaf1] pt-4 text-xs leading-5 text-[#958896]">
            O cancelamento encerra o acesso operacional quando o período pago
            terminar. Os dados permanecem bloqueados somente pelo tempo
            necessário às obrigações legais, profissionais e de segurança,
            conforme os Termos de Uso e a Política de Privacidade.
          </p>
        </section>

        <p className="mt-7 text-center text-xs text-[#99899a]">
          Ao contratar, consulte os{" "}
          <Link
            to="/termos-de-uso"
            className="font-semibold text-[#765b78] underline underline-offset-2"
          >
            Termos de Uso
          </Link>{" "}
          e a{" "}
          <Link
            to="/politica-de-privacidade"
            className="font-semibold text-[#765b78] underline underline-offset-2"
          >
            Política de Privacidade
          </Link>
          .
        </p>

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
