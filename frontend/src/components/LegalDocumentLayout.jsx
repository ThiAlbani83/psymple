import { Link } from "react-router-dom";
import logo from "../assets/logo.png";

export default function LegalDocumentLayout({
  title,
  version,
  description,
  children,
}) {
  return (
    <main className="h-dvh min-h-0 w-full overflow-y-auto overscroll-contain bg-[#faf8fb]">
      <header className="border-b border-[#eee7ef] bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
          <Link to="/" aria-label="Voltar ao Psymple">
            <img src={logo} alt="Psymple" className="h-11 w-44 object-cover" />
          </Link>
          <Link
            to="/entrar"
            className="text-sm font-semibold text-[#765b78] hover:text-[#4c354e]"
          >
            Acessar o Psymple
          </Link>
        </div>
      </header>

      <div className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
        <section className="rounded-3xl border border-[#eadfed] bg-white p-6 shadow-[0_12px_40px_rgba(74,40,64,0.06)] sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8c628f]">
            Documento legal · versão {version}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#3e3141] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-4 text-sm leading-6 text-[#877b89]">{description}</p>

          <div className="mt-5 rounded-xl border border-[#efdcc9] bg-[#fff8ef] p-4 text-xs leading-5 text-[#8a6348]">
            Este texto é uma versão operacional inicial e precisa ser revisado e
            validado por assessoria jurídica antes do lançamento público,
            incluindo a identificação completa da empresa e os contatos
            oficiais.
          </div>

          <article className="legal-document mt-8 space-y-7 text-sm leading-7 text-[#665866]">
            {children}
          </article>
        </section>

        <nav className="mt-6 flex flex-wrap justify-center gap-5 text-sm font-semibold text-[#765b78]">
          <Link to="/termos-de-uso">Termos de Uso</Link>
          <Link to="/politica-de-privacidade">Política de Privacidade</Link>
        </nav>
      </div>
    </main>
  );
}

export function LegalSection({ title, children }) {
  return (
    <section>
      <h2 className="text-lg font-semibold text-[#453748]">{title}</h2>
      <div className="mt-2 space-y-3">{children}</div>
    </section>
  );
}
