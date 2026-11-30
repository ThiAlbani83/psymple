import { useState } from "react";
import { Link } from "react-router-dom";
import { FaEye, FaMagnifyingGlass, FaPlus } from "react-icons/fa6";
import { usePatients } from "../hooks/usePatients";

function PatientsPage() {
  const [search, setSearch] = useState("");
  const [view, setView] = useState("active");
  const { patients, isLoading, error, reload } = usePatients();
  const filteredPatients = patients.filter(
    (patient) =>
      (view === "archived"
        ? patient.status === "Inativo"
        : patient.status !== "Inativo") &&
      `${patient.name} ${patient.email} ${patient.phone}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );

  return (
    <main className="h-screen min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-7 sm:px-8 sm:py-9 lg:px-11">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#3e3141] sm:text-[30px]">
              Pacientes
            </h1>
            <p className="mt-1 text-sm text-[#877b89]">
              Acompanhe os dados e atendimentos dos seus pacientes.
            </p>
          </div>
          <Link
            to="/pacientes/novo"
            className="flex h-11 items-center gap-2 rounded-xl bg-[#684d6c] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#583e5c]"
          >
            <FaPlus aria-hidden="true" className="text-xs" />
            Novo paciente
          </Link>
        </header>

        <section className="overflow-hidden rounded-2xl border border-[#f0eaf1] bg-white shadow-[0_3px_14px_rgba(74,40,64,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0eaf1] px-5 py-4 sm:px-6">
            <div className="flex items-center gap-1 rounded-xl bg-[#faf7fb] p-1">
              <button
                type="button"
                onClick={() => setView("active")}
                className={`h-9 rounded-lg px-3 text-xs font-semibold ${
                  view === "active"
                    ? "bg-white text-[#684d6c] shadow-sm"
                    : "text-[#958896]"
                }`}
              >
                Ativos
                <span className="ml-2 rounded-full bg-[#f4eaf5] px-2 py-0.5 text-[10px]">
                  {patients.filter((patient) => patient.status !== "Inativo").length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setView("archived")}
                className={`h-9 rounded-lg px-3 text-xs font-semibold ${
                  view === "archived"
                    ? "bg-white text-[#684d6c] shadow-sm"
                    : "text-[#958896]"
                }`}
              >
                Arquivados
                <span className="ml-2 rounded-full bg-[#f0edf0] px-2 py-0.5 text-[10px]">
                  {patients.filter((patient) => patient.status === "Inativo").length}
                </span>
              </button>
            </div>
            <label className="relative w-full sm:w-72">
              <span className="sr-only">Buscar pacientes</span>
              <FaMagnifyingGlass
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#a99aaa]"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar por nome, e-mail ou telefone"
                className="h-10 w-full rounded-xl border border-[#eee7ef] bg-white pl-10 pr-3 text-sm text-[#4c3b4e] outline-none transition placeholder:text-[#ad9ead] focus:border-[#c5a6c8] focus:ring-4 focus:ring-[#f4eaf5]"
              />
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#f0eaf1] bg-[#fcfafc] text-[11px] font-semibold uppercase tracking-wider text-[#99899a]">
                  <th className="px-6 py-3.5">Paciente</th>
                  <th className="px-4 py-3.5">Contato</th>
                  <th className="px-4 py-3.5">Idade</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Modalidade</th>
                  <th className="px-4 py-3.5">Última sessão</th>
                  <th className="px-4 py-3.5">Próxima sessão</th>
                  <th className="px-4 py-3.5 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f3eef3]">
                {isLoading && (
                  <tr>
                    <td
                      colSpan="8"
                      className="px-6 py-10 text-center text-sm text-[#958896]"
                    >
                      Carregando pacientes...
                    </td>
                  </tr>
                )}
                {!isLoading &&
                  filteredPatients.map((patient) => (
                  <tr
                    key={patient.id}
                    className="text-sm transition hover:bg-[#fcfafc]"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#f3e5f0] text-xs font-semibold text-[#895f80]">
                          {patient.initials}
                        </span>
                        <span className="font-semibold text-[#4a3c4c]">
                          {patient.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-[#665866]">{patient.phone}</p>
                      <p className="mt-0.5 text-xs text-[#99899a]">
                        {patient.email}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-[#665866]">
                      {patient.age} anos
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          patient.status === "Ativo"
                            ? "bg-[#edf5ef] text-[#63816a]"
                            : patient.status === "Aguardando"
                              ? "bg-[#fbf0e4] text-[#9a744d]"
                              : "bg-[#f2eff2] text-[#837383]"
                        }`}
                      >
                        {patient.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-[#665866]">
                      {patient.modality}
                    </td>
                    <td className="px-4 py-4 text-[#665866]">
                      {patient.lastSession}
                    </td>
                    <td className="px-4 py-4 text-[#665866]">
                      {patient.nextSession}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <Link
                        to={`/pacientes/${patient.id}`}
                        aria-label={`Visualizar ${patient.name}`}
                        title={`Visualizar ${patient.name}`}
                        className="inline-flex size-9 items-center justify-center rounded-lg border border-[#eee7ef] text-[#765b78] transition hover:border-[#d9cadd] hover:bg-[#f8f2f9] hover:text-[#603d63]"
                      >
                        <FaEye aria-hidden="true" className="text-sm" />
                      </Link>
                    </td>
                  </tr>
                  ))}
                {!isLoading && error && (
                  <tr>
                    <td
                      colSpan="8"
                      className="px-6 py-10 text-center text-sm text-[#9a574f]"
                    >
                      <p>{error}</p>
                      <button
                        type="button"
                        onClick={reload}
                        className="mt-3 font-semibold text-[#765b78] underline"
                      >
                        Tentar novamente
                      </button>
                    </td>
                  </tr>
                )}
                {!isLoading && !error && filteredPatients.length === 0 && (
                  <tr>
                    <td
                      colSpan="8"
                      className="px-6 py-10 text-center text-sm text-[#958896]"
                    >
                      {view === "archived"
                        ? "Nenhum paciente arquivado."
                        : "Nenhum paciente ativo encontrado."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}

export default PatientsPage;
