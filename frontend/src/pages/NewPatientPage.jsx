import { useState } from "react";
import { useAuth } from "@clerk/react";
import { Link, useNavigate } from "react-router-dom";
import { FaArrowLeft } from "react-icons/fa6";
import { apiRequest } from "../lib/api";

function NewPatientPage() {
  const navigate = useNavigate();
  const { getToken } = useAuth();
  const [isMinor, setIsMinor] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    payload.isMinor = isMinor;

    try {
      await apiRequest("/patients", getToken, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      navigate("/pacientes");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3.5 text-sm text-[#4c3b4e] outline-none transition placeholder:text-[#ad9ead] focus:border-[#c5a6c8] focus:ring-4 focus:ring-[#f4eaf5]";

  return (
    <main className="h-screen min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[980px] px-5 py-7 sm:px-8 sm:py-9 lg:px-11">
        <Link
          to="/pacientes"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-[#765b78] transition hover:text-[#4c354e]"
        >
          <FaArrowLeft aria-hidden="true" className="text-xs" />
          Voltar para pacientes
        </Link>

        <header className="mb-7">
          <h1 className="text-2xl font-semibold tracking-tight text-[#3e3141] sm:text-[30px]">
            Novo paciente
          </h1>
          <p className="mt-1 text-sm text-[#877b89]">
            Cadastre as informações principais para iniciar o acompanhamento.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#f0eaf1] bg-white p-5 shadow-[0_3px_14px_rgba(74,40,64,0.03)] sm:p-7"
        >
          <h2 className="text-base font-semibold text-[#453748]">
            Dados pessoais
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-medium text-[#665866] sm:col-span-2">
              Nome completo
              <input
                name="name"
                required
                placeholder="Nome do paciente"
                className={inputClass}
              />
            </label>
            <label className="text-sm font-medium text-[#665866]">
              CPF
              <input
                name="cpf"
                required
                placeholder="000.000.000-00"
                className={inputClass}
              />
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Data de nascimento
              <input
                name="birthDate"
                required
                type="date"
                className={inputClass}
              />
            </label>
            <label className="flex h-11 items-center gap-3 rounded-xl border border-[#eee7ef] px-3.5 text-sm font-medium text-[#665866] sm:mt-6">
              <input
                type="checkbox"
                checked={isMinor}
                onChange={(event) => setIsMinor(event.target.checked)}
                className="size-4 accent-[#684d6c]"
              />
              Paciente menor de idade
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Telefone
              <input
                name="phone"
                required
                type="tel"
                placeholder="(00) 00000-0000"
                className={inputClass}
              />
            </label>
            <label className="text-sm font-medium text-[#665866]">
              E-mail
              <input
                name="email"
                required
                type="email"
                placeholder="paciente@email.com"
                className={inputClass}
              />
            </label>
          </div>

          {isMinor && (
            <section className="mt-8 border-t border-[#f3eef3] pt-6">
              <h2 className="text-base font-semibold text-[#453748]">
                Responsável legal
              </h2>
              <p className="mt-1 text-xs text-[#958896]">
                Informe os dados da pessoa responsável pelo paciente.
              </p>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <label className="text-sm font-medium text-[#665866] sm:col-span-2">
                  Nome completo
                  <input
                    name="guardianName"
                    required
                    placeholder="Nome do responsável"
                    className={inputClass}
                  />
                </label>
                <label className="text-sm font-medium text-[#665866]">
                  Grau de parentesco
                  <select
                    name="guardianRelation"
                    className={inputClass}
                    defaultValue="Mãe"
                  >
                    <option>Mãe</option>
                    <option>Pai</option>
                    <option>Tutor(a)</option>
                    <option>Outro responsável</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-[#665866]">
                  CPF do responsável
                  <input
                    name="guardianCpf"
                    required
                    placeholder="000.000.000-00"
                    className={inputClass}
                  />
                </label>
                <label className="text-sm font-medium text-[#665866]">
                  Telefone do responsável
                  <input
                    name="guardianPhone"
                    required
                    type="tel"
                    placeholder="(00) 00000-0000"
                    className={inputClass}
                  />
                </label>
                <label className="text-sm font-medium text-[#665866]">
                  E-mail do responsável
                  <input
                    name="guardianEmail"
                    required
                    type="email"
                    placeholder="responsavel@email.com"
                    className={inputClass}
                  />
                </label>
              </div>
            </section>
          )}

          <h2 className="mt-8 border-t border-[#f3eef3] pt-6 text-base font-semibold text-[#453748]">
            Dados do atendimento
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-medium text-[#665866]">
              Modalidade
              <select
                name="modality"
                className={inputClass}
                defaultValue="Presencial"
              >
                <option>Presencial</option>
                <option>Online</option>
              </select>
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Status
              <select name="status" className={inputClass} defaultValue="Ativo">
                <option>Ativo</option>
                <option>Aguardando</option>
                <option>Inativo</option>
              </select>
            </label>
            <label className="text-sm font-medium text-[#665866] sm:col-span-2">
              Observações
              <textarea
                name="notes"
                rows="4"
                placeholder="Informações relevantes para o acompanhamento..."
                className="mt-2 w-full resize-none rounded-xl border border-[#eee7ef] bg-white px-3.5 py-3 text-sm text-[#4c3b4e] outline-none transition placeholder:text-[#ad9ead] focus:border-[#c5a6c8] focus:ring-4 focus:ring-[#f4eaf5]"
              />
            </label>
            <label className="flex items-start gap-3 rounded-xl border border-[#eee7ef] bg-[#fcfafc] p-3.5 text-sm leading-5 text-[#665866] sm:col-span-2">
              <input
                type="checkbox"
                name="whatsappConsent"
                className="mt-0.5 size-4 shrink-0 accent-[#684d6c]"
              />
              <span>
                O paciente, ou responsável legal, autorizou receber lembretes
                de agendamento pelo WhatsApp e pode revogar essa autorização.
              </span>
            </label>
          </div>

          <div className="mt-7 flex flex-wrap justify-end gap-3 border-t border-[#f3eef3] pt-5">
            {error && (
              <p
                role="alert"
                className="mb-2 w-full rounded-xl bg-[#fff3f0] px-4 py-3 text-sm text-[#9a574f]"
              >
                {error}
              </p>
            )}
            <Link
              to="/pacientes"
              className="flex h-11 items-center rounded-xl border border-[#eee7ef] px-4 text-sm font-semibold text-[#765b78] transition hover:bg-[#faf7fb]"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-11 items-center rounded-xl bg-[#684d6c] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#583e5c] disabled:cursor-wait disabled:opacity-60"
            >
              {isSubmitting ? "Cadastrando..." : "Cadastrar paciente"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

export default NewPatientPage;
