import { formatSessionDate } from "../../utils/formatSessionDate";
import SessionTemplatePicker from "./SessionTemplatePicker";

const clinicalFields = [
  ["summary", "Resumo da sessão", "Descreva o objetivo e o desenvolvimento da sessão."],
  ["interventions", "Intervenções realizadas", "Técnicas, exercícios e abordagens utilizadas."],
  ["observations", "Observações clínicas", "Comportamentos, emoções e informações relevantes."],
  ["plan", "Encaminhamento para a próxima sessão", "Tarefas, metas e próximos passos."],
];

export default function SessionFormFields({ draft, onChange }) {
  const updateField = (field, value) =>
    onChange({ ...draft, [field]: value });

  return (
    <>
      <SessionTemplatePicker draft={draft} onChange={onChange} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-[#665866]">
          Data
          <input
            type="date"
            value={draft.dateValue}
            onChange={(event) =>
              onChange({
                ...draft,
                dateValue: event.target.value,
                date: formatSessionDate(event.target.value),
              })
            }
            className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3.5 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8] focus:ring-4 focus:ring-[#f4eaf5]"
          />
        </label>
        <label className="text-sm font-medium text-[#665866]">
          Horário
          <input
            type="time"
            value={draft.time?.replace(".", ":")}
            onChange={(event) => updateField("time", event.target.value)}
            className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3.5 text-sm text-[#4c3b4e] outline-none focus:border-[#c5a6c8] focus:ring-4 focus:ring-[#f4eaf5]"
          />
        </label>
      </div>
      <div className="mt-4 grid gap-4">
        {clinicalFields
          .filter(
            ([field]) =>
              !draft.templateFieldKeys ||
              draft.templateFieldKeys.includes(field),
          )
          .map(([field, label, placeholder]) => (
          <label key={field} className="text-sm font-medium text-[#665866]">
            {label}
            <textarea
              rows="3"
              value={draft[field]}
              onChange={(event) => updateField(field, event.target.value)}
              placeholder={placeholder}
              className="mt-2 w-full resize-none rounded-xl border border-[#eee7ef] px-3.5 py-3 text-sm leading-6 text-[#4c3b4e] outline-none placeholder:text-[#ad9ead] focus:border-[#c5a6c8] focus:ring-4 focus:ring-[#f4eaf5]"
            />
          </label>
          ))}
        {(draft.customFields || []).map((field, index) => (
          <label key={field.key} className="text-sm font-medium text-[#665866]">
            {field.label}
            <textarea
              rows="3"
              value={field.value || ""}
              onChange={(event) =>
                onChange({
                  ...draft,
                  customFields: draft.customFields.map((item, itemIndex) =>
                    itemIndex === index
                      ? { ...item, value: event.target.value }
                      : item,
                  ),
                })
              }
              className="mt-2 w-full resize-none rounded-xl border border-[#eee7ef] px-3.5 py-3 text-sm leading-6 text-[#4c3b4e] outline-none focus:border-[#c5a6c8]"
            />
          </label>
        ))}
      </div>
    </>
  );
}
