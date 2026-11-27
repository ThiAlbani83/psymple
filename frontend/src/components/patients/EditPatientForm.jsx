import { useState } from "react";

export default function EditPatientForm({
  patient,
  isSaving,
  error,
  onCancel,
  onSave,
}) {
  const [isMinor, setIsMinor] = useState(Boolean(patient.isMinor));
  const inputClass =
    "mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3.5 text-sm text-[#4c3b4e] outline-none transition focus:border-[#c5a6c8] focus:ring-4 focus:ring-[#f4eaf5]";

  const handleSubmit = (event) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    onSave({ ...payload, isMinor });
  };

  return (
    <form onSubmit={handleSubmit} className="p-5 sm:p-6">
      <h2 className="text-base font-semibold text-[#453748]">
        Editar dados do paciente
      </h2>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium text-[#665866] sm:col-span-2">
          Nome completo
          <input
            name="name"
            required
            defaultValue={patient.name}
            className={inputClass}
          />
        </label>
        <label className="text-sm font-medium text-[#665866]">
          CPF
          <input
            name="cpf"
            required
            defaultValue={patient.cpf || ""}
            className={inputClass}
          />
        </label>
        <label className="text-sm font-medium text-[#665866]">
          Data de nascimento
          <input
            name="birthDate"
            required
            type="date"
            defaultValue={patient.birthDate}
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
            defaultValue={patient.phone}
            className={inputClass}
          />
        </label>
        <label className="text-sm font-medium text-[#665866]">
          E-mail
          <input
            name="email"
            required
            type="email"
            defaultValue={patient.email}
            className={inputClass}
          />
        </label>
      </div>

      {isMinor && (
        <section className="mt-7 border-t border-[#f3eef3] pt-6">
          <h3 className="text-base font-semibold text-[#453748]">
            Responsável legal
          </h3>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-medium text-[#665866] sm:col-span-2">
              Nome completo
              <input
                name="guardianName"
                required
                defaultValue={patient.legalGuardian?.name || ""}
                className={inputClass}
              />
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Grau de parentesco
              <select
                name="guardianRelation"
                defaultValue={patient.legalGuardian?.relation || "Mãe"}
                className={inputClass}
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
                defaultValue={patient.legalGuardian?.cpf || ""}
                className={inputClass}
              />
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Telefone do responsável
              <input
                name="guardianPhone"
                required
                type="tel"
                defaultValue={patient.legalGuardian?.phone || ""}
                className={inputClass}
              />
            </label>
            <label className="text-sm font-medium text-[#665866]">
              E-mail do responsável
              <input
                name="guardianEmail"
                required
                type="email"
                defaultValue={patient.legalGuardian?.email || ""}
                className={inputClass}
              />
            </label>
          </div>
        </section>
      )}

      <div className="mt-7 grid gap-5 border-t border-[#f3eef3] pt-6 sm:grid-cols-2">
        <label className="text-sm font-medium text-[#665866]">
          Modalidade
          <select
            name="modality"
            defaultValue={patient.modality}
            className={inputClass}
          >
            <option>Presencial</option>
            <option>Online</option>
          </select>
        </label>
        <label className="text-sm font-medium text-[#665866]">
          Status
          <select
            name="status"
            defaultValue={patient.status}
            className={inputClass}
          >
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
            defaultValue={patient.notes || ""}
            className="mt-2 w-full resize-none rounded-xl border border-[#eee7ef] bg-white px-3.5 py-3 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8] focus:ring-4 focus:ring-[#f4eaf5]"
          />
        </label>
        <label className="flex items-start gap-3 rounded-xl border border-[#eee7ef] bg-[#fcfafc] p-3.5 text-sm leading-5 text-[#665866] sm:col-span-2">
          <input
            type="checkbox"
            name="whatsappConsent"
            defaultChecked={patient.whatsappConsent}
            className="mt-0.5 size-4 shrink-0 accent-[#684d6c]"
          />
          <span>
            O paciente, ou responsável legal, autoriza lembretes de agendamento
            pelo WhatsApp. Desmarque para revogar o consentimento.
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
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="h-11 rounded-xl border border-[#eee7ef] px-4 text-sm font-semibold text-[#765b78]"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="h-11 rounded-xl bg-[#684d6c] px-5 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60"
        >
          {isSaving ? "Salvando..." : "Salvar alterações"}
        </button>
      </div>
    </form>
  );
}
