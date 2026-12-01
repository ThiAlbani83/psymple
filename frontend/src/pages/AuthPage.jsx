import { SignIn, SignUp, useAuth } from "@clerk/react";
import { Navigate, useSearchParams } from "react-router-dom";
import logo from "../assets/logo.png";

const clerkAppearance = {
  variables: {
    colorPrimary: "#684d6c",
    colorText: "#3e3141",
    colorTextSecondary: "#877b89",
    colorBackground: "#ffffff",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full",
    cardBox: "w-full shadow-none",
    card: "w-full bg-transparent shadow-none",
    headerTitle: "text-[#3e3141]",
    headerSubtitle: "text-[#877b89]",
    socialButtonsBlockButton:
      "border-[#eee7ef] hover:bg-[#faf7fb] text-[#4c3b4e]",
    formButtonPrimary:
      "bg-[#684d6c] hover:bg-[#583e5c] shadow-sm normal-case",
    footerActionLink: "text-[#765b78] hover:text-[#4c354e]",
  },
};

export default function AuthPage({ mode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const [searchParams] = useSearchParams();
  const redirectUrl = searchParams.get("redirect_url") || "/";

  if (isLoaded && isSignedIn) {
    return <Navigate to={redirectUrl} replace />;
  }

  const isSignIn = mode === "sign-in";

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1.05fr)_minmax(440px,0.95fr)]">
      <section className="relative hidden overflow-hidden bg-[#f3eaf4] lg:flex">
        <div className="absolute -left-24 -top-20 size-80 rounded-full bg-[#e9d9eb] blur-3xl" />
        <div className="absolute -bottom-24 -right-24 size-96 rounded-full bg-[#dfecdf] blur-3xl" />
        <div className="relative z-10 flex w-full flex-col justify-between p-12 xl:p-16">
          <img src={logo} alt="Psymple" className="h-14 w-52 object-cover" />
          <div className="max-w-xl">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#8c628f]">
              Gestão com cuidado
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight text-[#3e3141] xl:text-5xl">
              Mais organização para você cuidar de cada história.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-[#766579]">
              Pacientes, agenda e registros clínicos em um único espaço seguro
              e acolhedor.
            </p>
          </div>
          <p className="text-sm text-[#8c7b8e]">
            Uma rotina mais simples. Um cuidado mais presente.
          </p>
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center bg-[#faf8fb] px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <img
            src={logo}
            alt="Psymple"
            className="mb-10 h-14 w-52 object-cover lg:hidden"
          />
          <div className="mb-7">
            <p className="text-sm font-semibold text-[#8c628f]">
              {isSignIn ? "Bem-vindo de volta" : "Comece por aqui"}
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#3e3141]">
              {isSignIn ? "Acesse sua conta" : "Crie sua conta"}
            </h2>
            <p className="mt-2 text-sm text-[#877b89]">
              {isSignIn
                ? "Entre para continuar acompanhando seu consultório."
                : "Organize seu consultório em um só lugar."}
            </p>
          </div>

          {isSignIn ? (
            <SignIn
              path="/entrar"
              routing="path"
              signUpUrl="/cadastro"
              fallbackRedirectUrl={redirectUrl}
              appearance={clerkAppearance}
            />
          ) : (
            <SignUp
              path="/cadastro"
              routing="path"
              signInUrl="/entrar"
              fallbackRedirectUrl="/"
              appearance={clerkAppearance}
            />
          )}
          <p className="mt-6 text-center text-[11px] leading-5 text-[#99899a]">
            Ao continuar, consulte os{" "}
            <a
              href="/termos-de-uso"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#765b78] underline underline-offset-2"
            >
              Termos de Uso
            </a>{" "}
            e a{" "}
            <a
              href="/politica-de-privacidade"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#765b78] underline underline-offset-2"
            >
              Política de Privacidade
            </a>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
