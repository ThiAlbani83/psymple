export default function PatientSidebar({ patient, sessionCount, onEdit }) {
  return (
    <aside className="space-y-6">
      <section className="rounded-2xl border border-[#f0eaf1] bg-white p-5 shadow-[0_3px_14px_rgba(74,40,64,0.03)]">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#453748]">
            Dados do paciente
          </h2>
          <button
            type="button"
            onClick={onEdit}
            className="text-xs font-semibold text-[#765b78] hover:text-[#4c354e]"
          >
            Editar
          </button>
        </div>
        <dl className="mt-4 space-y-4 text-sm">
          {patient.birthDate && (
            <div>
              <dt className="text-xs text-[#958896]">Data de nascimento</dt>
              <dd className="mt-1 text-[#665866]">{patient.birthDate}</dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-[#958896]">Telefone</dt>
            <dd className="mt-1 text-[#665866]">{patient.phone}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#958896]">E-mail</dt>
            <dd className="mt-1 break-all text-[#665866]">{patient.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#958896]">Próxima sessão</dt>
            <dd className="mt-1 text-[#665866]">{patient.nextSession}</dd>
          </div>
        </dl>
      </section>

      {patient.legalGuardian && (
        <section className="rounded-2xl border border-[#f0eaf1] bg-white p-5 shadow-[0_3px_14px_rgba(74,40,64,0.03)]">
          <h2 className="text-base font-semibold text-[#453748]">
            Responsável legal
          </h2>
          <dl className="mt-4 space-y-4 text-sm">
            {[
              ["Nome", patient.legalGuardian.name],
              ["Grau de parentesco", patient.legalGuardian.relation],
              ["CPF", patient.legalGuardian.cpf],
              ["Telefone", patient.legalGuardian.phone],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-[#958896]">{label}</dt>
                <dd className="mt-1 text-[#665866]">{value}</dd>
              </div>
            ))}
            <div>
              <dt className="text-xs text-[#958896]">E-mail</dt>
              <dd className="mt-1 break-all text-xs text-[#958896]">
                {patient.legalGuardian.email}
              </dd>
            </div>
          </dl>
        </section>
      )}

      <section className="rounded-2xl border border-[#f0eaf1] bg-white p-5 shadow-[0_3px_14px_rgba(74,40,64,0.03)]">
        <h2 className="text-base font-semibold text-[#453748]">
          Resumo do cuidado
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#faf7fb] px-3 py-4">
            <p className="text-xs text-[#958896]">Sessões</p>
            <p className="mt-1 text-xl font-semibold text-[#453748]">
              {sessionCount}
            </p>
          </div>
          <div className="rounded-xl bg-[#f7faf8] px-3 py-4">
            <p className="text-xs text-[#958896]">Status</p>
            <p className="mt-1 text-sm font-semibold text-[#453748]">
              {patient.status}
            </p>
          </div>
        </div>
      </section>
    </aside>
  );
}
