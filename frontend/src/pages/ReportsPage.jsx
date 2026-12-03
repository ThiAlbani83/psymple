import { useAuth } from "@clerk/react";
import { useEffect, useState } from "react";
import { FaFileLines, FaPrint } from "react-icons/fa6";
import { apiRequest } from "../lib/api";
import { usePatients } from "../hooks/usePatients";

const money = (value) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value || 0));

const currentMonth = () => new Date().toISOString().slice(0, 7);
const currentDate = () => new Date().toISOString().slice(0, 10);

function printable(reportType, report, title) {
  const printWindow = window.open("", "_blank", "width=900,height=1000");
  if (!printWindow) throw new Error("Permita pop-ups para visualizar o relatório.");
  const documentContent = document.getElementById("report-preview")?.innerHTML;
  printWindow.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:Arial,sans-serif;color:#392f3b;padding:36px;font-size:13px}h1{font-size:23px;margin:0 0 5px}h2{font-size:16px;margin-top:28px}.muted{color:#777}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:22px 0}.card{border:1px solid #ddd;border-radius:10px;padding:14px}.card strong{display:block;font-size:20px;margin-top:5px}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{text-align:left;border-bottom:1px solid #eee;padding:9px 7px;font-size:12px}th{background:#faf7fb;text-transform:uppercase;font-size:10px;color:#777}.receipt{max-width:680px;margin:auto;border:1px solid #ddd;border-radius:14px;padding:36px}.value{font-size:30px;font-weight:700}.no-print{display:none}@page{size:A4;margin:16mm}</style></head><body><div class="${reportType === "receipt" ? "receipt" : ""}">${documentContent || ""}</div><script>window.print()</script></body></html>`);
  printWindow.document.close();
  return report;
}

export default function ReportsPage() {
  const { getToken } = useAuth();
  const { patients } = usePatients();
  const [type, setType] = useState("finance");
  const [month, setMonth] = useState(currentMonth());
  const [from, setFrom] = useState(currentMonth() + "-01");
  const [to, setTo] = useState(currentDate());
  const [receiptEntryId, setReceiptEntryId] = useState("");
  const [report, setReport] = useState(null);
  const [paidEntries, setPaidEntries] = useState([]);
  const [profile, setProfile] = useState({
    name: "",
    registration: "",
    document: "",
    address: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [profileSaved, setProfileSaved] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [anamnesisRecordId, setAnamnesisRecordId] = useState("");
  const [anamnesisRecords, setAnamnesisRecords] = useState([]);
  const [includeEmpty, setIncludeEmpty] = useState(false);
  const [clinicalSections, setClinicalSections] = useState([
    "basic",
    "complaint",
    "plan",
    "goals",
    "milestones",
    "next-steps",
  ]);

  useEffect(() => {
    let isActive = true;
    apiRequest(`/finance?month=${month}`, getToken)
      .then((data) => {
        if (!isActive) return;
        setPaidEntries(data.entries.filter((entry) => entry.status === "paid"));
      })
      .catch((requestError) => {
        if (isActive) setError(requestError.message);
      });
    return () => {
      isActive = false;
    };
  }, [getToken, month]);

  useEffect(() => {
    let isActive = true;
    if (!patientId || type !== "anamnesis") {
      return () => {
        isActive = false;
      };
    }
    apiRequest(`/patients/${patientId}/anamnesis`, getToken)
      .then((data) => {
        if (isActive) setAnamnesisRecords(data);
      })
      .catch((requestError) => {
        if (isActive) setError(requestError.message);
      });
    return () => {
      isActive = false;
    };
  }, [getToken, patientId, type]);

  const downloadFiscalCsv = async () => {
    setError("");
    try {
      const token = await getToken();
      const base = import.meta.env.VITE_API_URL || "http://localhost:3001";
      const response = await fetch(
        `${base}/api/reports/fiscal.csv?month=${month}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!response.ok) {
        throw new Error("Não foi possível exportar o arquivo fiscal.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `relatorio-fiscal-${month}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const generate = async () => {
    setIsLoading(true);
    setError("");
    setReport(null);
    try {
      if (type === "fiscal") {
        setReport({
          generatedAt: new Date(),
        });
        return;
      }
      const path =
        type === "finance"
          ? `/reports/finance?month=${month}`
          : type === "attendance"
            ? `/reports/attendance?from=${from}&to=${to}`
            : type === "receipt"
              ? `/reports/receipt/${receiptEntryId}`
              : type === "patient"
                ? `/reports/patient/${patientId}?include=${clinicalSections.join(",")}`
                : type === "evolution"
                  ? `/reports/evolution/${patientId}?from=${from}&to=${to}`
                  : type === "anamnesis"
                    ? `/reports/anamnesis/${patientId}${
                        anamnesisRecordId ? `?recordId=${anamnesisRecordId}` : ""
                      }`
                    : `/reports/consultory?month=${month}`;
      const data = await apiRequest(path, getToken);
      setReport(data);
      if (data.professional) setProfile(data.professional);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  };

  const saveProfile = async () => {
    setError("");
    try {
      await apiRequest("/finance/professional-profile", getToken, {
        method: "PATCH",
        body: JSON.stringify(profile),
      });
      setProfileSaved(true);
      window.setTimeout(() => setProfileSaved(false), 2500);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const title =
    type === "finance"
      ? `Relatório financeiro - ${month}`
      : type === "attendance"
        ? `Relatório de presença - ${from} a ${to}`
        : type === "receipt"
          ? `Recibo ${report?.receiptNumber || ""}`
          : type === "patient"
            ? "Resumo do paciente"
            : type === "evolution"
              ? "Evolução por período"
              : type === "anamnesis"
                ? "Anamnese"
                : type === "consultory"
                  ? "Relatório do consultório"
                  : "Relatório fiscal";

  return (
    <main className="h-screen min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-7xl px-5 py-7 sm:px-8 sm:py-9">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight text-[#3e3141] sm:text-[30px]">
            Relatórios
          </h1>
          <p className="mt-1 text-sm text-[#877b89]">
            Visualize, imprima ou salve relatórios em PDF.
          </p>
        </header>

        {error && (
          <p role="alert" className="mt-5 rounded-xl bg-[#fff3f0] p-3 text-sm text-[#9a574f]">
            {error}
          </p>
        )}

        <section className="mt-7 rounded-2xl border border-[#f0eaf1] bg-white p-5">
          <div className="grid gap-4 md:grid-cols-[220px_1fr_1fr_auto]">
            <label className="text-sm font-medium text-[#665866]">
              Tipo
              <select
                value={type}
                onChange={(event) => {
                  setType(event.target.value);
                  setReport(null);
                  setAnamnesisRecords([]);
                }}
                className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3 text-sm"
              >
                <option value="finance">Financeiro mensal</option>
                <option value="attendance">Agenda e presença</option>
                <option value="receipt">Recibo individual</option>
                <option value="patient">Resumo individual do paciente</option>
                <option value="evolution">Evolução por período</option>
                <option value="anamnesis">Anamnese preenchida</option>
                <option value="consultory">Relatório do consultório</option>
                <option value="fiscal">Exportação fiscal CSV</option>
              </select>
            </label>
            {(type === "finance" ||
              type === "consultory" ||
              type === "fiscal") && (
              <label className="text-sm font-medium text-[#665866]">
                Mês
                <input
                  type="month"
                  value={month}
                  onChange={(event) => setMonth(event.target.value)}
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3 text-sm"
                />
              </label>
            )}
            {(type === "attendance" || type === "evolution") && (
              <>
                <label className="text-sm font-medium text-[#665866]">
                  De
                  <input
                    type="date"
                    value={from}
                    onChange={(event) => setFrom(event.target.value)}
                    className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3 text-sm"
                  />
                </label>
                <label className="text-sm font-medium text-[#665866]">
                  Até
                  <input
                    type="date"
                    value={to}
                    onChange={(event) => setTo(event.target.value)}
                    className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3 text-sm"
                  />
                </label>
              </>
            )}
            {type === "receipt" && (
              <label className="text-sm font-medium text-[#665866] md:col-span-2">
                Pagamento recebido
                <select
                  value={receiptEntryId}
                  onChange={(event) => setReceiptEntryId(event.target.value)}
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3 text-sm"
                >
                  <option value="">Selecione um lançamento pago</option>
                  {paidEntries.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {patients.find((patient) => patient.id === entry.patientId)
                        ?.name || "Paciente"}{" "}
                      · {entry.description} · {money(entry.amount)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {["patient", "evolution", "anamnesis"].includes(type) && (
              <label className="text-sm font-medium text-[#665866]">
                Paciente
                <select
                  value={patientId}
                  onChange={(event) => {
                    setPatientId(event.target.value);
                    setAnamnesisRecordId("");
                    setAnamnesisRecords([]);
                  }}
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3 text-sm"
                >
                  <option value="">Selecione</option>
                  {patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {type === "anamnesis" && (
              <label className="text-sm font-medium text-[#665866]">
                Registro
                <select
                  value={anamnesisRecordId}
                  onChange={(event) =>
                    setAnamnesisRecordId(event.target.value)
                  }
                  disabled={!patientId}
                  className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3 text-sm disabled:bg-[#f5f2f5]"
                >
                  <option value="">Todas as anamneses</option>
                  {anamnesisRecords.map((record) => (
                    <option key={record.id} value={record.id}>
                      {record.templateName} ·{" "}
                      {new Date(record.updatedAt).toLocaleDateString("pt-BR")}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              type="button"
              onClick={generate}
              disabled={
                isLoading ||
                (type === "receipt" && !receiptEntryId) ||
                (["patient", "evolution", "anamnesis"].includes(type) &&
                  !patientId)
              }
              className="h-11 self-end rounded-xl bg-[#684d6c] px-5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {isLoading ? "Gerando..." : "Visualizar relatório"}
            </button>
          </div>
          {type === "fiscal" && (
            <button
              type="button"
              onClick={downloadFiscalCsv}
              className="mt-4 h-10 rounded-xl border border-[#eee7ef] px-4 text-xs font-semibold text-[#765b78]"
            >
              Exportar CSV para contabilidade
            </button>
          )}
        </section>
        {type === "patient" && (
          <section className="mt-4 rounded-2xl border border-[#eee7ef] bg-white p-5">
            <p className="text-sm font-semibold text-[#453748]">
              Seções a incluir
            </p>
            <p className="mt-1 text-xs text-[#958896]">
              Somente os itens selecionados serão consultados e exibidos.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {[
                ["basic", "Dados básicos"],
                ["complaint", "Queixa principal"],
                ["plan", "Plano terapêutico"],
                ["goals", "Objetivos e indicadores"],
                ["milestones", "Marcos"],
                ["evolution-summary", "Resumo da evolução"],
                ["all-evolution", "Evolução cronológica"],
                ["interventions", "Intervenções"],
                ["observations", "Observações internas"],
                ["next-steps", "Encaminhamentos"],
                ["custom-fields", "Campos personalizados"],
                ["anamnesis", "Relacionar anamneses disponíveis"],
              ].map(([value, label]) => (
                <label
                  key={value}
                  className="flex items-center gap-2 rounded-lg border border-[#eee7ef] px-3 py-2 text-xs text-[#665866]"
                >
                  <input
                    type="checkbox"
                    checked={clinicalSections.includes(value)}
                    onChange={(event) =>
                      setClinicalSections((current) =>
                        event.target.checked
                          ? [...current, value]
                          : current.filter((section) => section !== value),
                      )
                    }
                    className="accent-[#684d6c]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </section>
        )}
        {type === "anamnesis" && (
          <label className="mt-4 flex items-center gap-2 rounded-xl border border-[#eee7ef] bg-white px-4 py-3 text-sm text-[#665866]">
            <input
              type="checkbox"
              checked={includeEmpty}
              onChange={(event) => setIncludeEmpty(event.target.checked)}
              className="accent-[#684d6c]"
            />
            Incluir campos vazios na impressão
          </label>
        )}

        <section className="mt-5 rounded-2xl border border-[#f0eaf1] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#453748]">
                Identidade do profissional
              </h2>
              <p className="mt-1 text-xs text-[#958896]">
                Usada nos relatórios financeiros e recibos.
              </p>
            </div>
            <button
              type="button"
              onClick={saveProfile}
              className="h-9 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78]"
            >
              {profileSaved ? "Salvo" : "Salvar identificação"}
            </button>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {[
              ["name", "Nome profissional ou clínica"],
              ["registration", "CRP/registro profissional"],
              ["document", "CPF ou CNPJ"],
              ["address", "Endereço/contato"],
            ].map(([key, label]) => (
              <label key={key} className="text-xs font-medium text-[#766579]">
                {label}
                <input
                  value={profile[key]}
                  onChange={(event) =>
                    setProfile((current) => ({
                      ...current,
                      [key]: event.target.value,
                    }))
                  }
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] px-3 text-sm outline-none"
                />
              </label>
            ))}
          </div>
        </section>

        {report && (
          <section className="mt-5 rounded-2xl border border-[#f0eaf1] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f3eef3] pb-4">
              <div className="flex items-center gap-2">
                <FaFileLines aria-hidden="true" className="text-[#86598a]" />
                <p className="text-sm font-semibold text-[#453748]">Pré-visualização</p>
              </div>
              <button
                type="button"
                onClick={() => printable(type, report, title)}
                className="flex h-10 items-center gap-2 rounded-xl bg-[#684d6c] px-4 text-xs font-semibold text-white"
              >
                <FaPrint aria-hidden="true" />
                Imprimir / salvar PDF
              </button>
            </div>

            <div id="report-preview" className="mt-5">
              {type === "finance" && (
                <>
                  <h1>Relatório financeiro</h1>
                  <p className="muted">{report.month}</p>
                  <div className="grid">
                    <div className="card">Recebido<strong>{money(report.totals.received)}</strong></div>
                    <div className="card">Pendente<strong>{money(report.totals.pending)}</strong></div>
                    <div className="card">Isento<strong>{money(report.totals.waived)}</strong></div>
                  </div>
                  <table>
                    <thead><tr><th>Data</th><th>Paciente</th><th>Descrição</th><th>Status</th><th>Valor</th></tr></thead>
                    <tbody>
                      {report.entries.map((entry) => (
                        <tr key={entry.id}>
                          <td>{entry.dueDate}</td>
                          <td>{entry.patientName}</td>
                          <td>{entry.description}</td>
                          <td>{entry.status}</td>
                          <td>{money(entry.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
              {type === "attendance" && (
                <>
                  <h1>Agenda e presença</h1>
                  <p className="muted">{report.from} a {report.to}</p>
                  <div className="grid">
                    <div className="card">Realizadas<strong>{report.totals.Realizado}</strong></div>
                    <div className="card">Faltas<strong>{report.totals.Falta}</strong></div>
                    <div className="card">Taxa de presença<strong>{report.totals.attendanceRate ?? "—"}%</strong></div>
                  </div>
                  <table>
                    <thead><tr><th>Data</th><th>Hora</th><th>Paciente</th><th>Modalidade</th><th>Status</th></tr></thead>
                    <tbody>
                      {report.appointments.map((appointment) => (
                        <tr key={appointment.id}>
                          <td>{appointment.date}</td>
                          <td>{appointment.time}</td>
                          <td>{appointment.patientName}</td>
                          <td>{appointment.modality}</td>
                          <td>{appointment.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
              {type === "receipt" && (
                <>
                  <h1>Recibo de pagamento</h1>
                  <p className="muted">{report.receiptNumber}</p>
                  <p>Recebemos de <strong>{report.patientName}</strong> o valor de:</p>
                  <p className="value">{money(report.amount)}</p>
                  <p>Referente a: {report.description}</p>
                  <p>Forma de pagamento: {report.paymentMethod || "Não informada"}</p>
                  <p>Emitido em: {new Date(report.issuedAt).toLocaleString("pt-BR")}</p>
                </>
              )}
              {type === "patient" && (
                <>
                  <h1>Resumo individual do paciente</h1>
                  {report.patient && (
                    <>
                      <p><strong>{report.patient.name}</strong></p>
                      <p className="muted">
                        {report.patient.age} anos · {report.patient.modality} ·{" "}
                        {report.patient.phone} · {report.patient.email}
                      </p>
                    </>
                  )}
                  {report.medicalRecord.chiefComplaint && (
                    <>
                      <h2>Motivo do acompanhamento</h2>
                      <p>{report.medicalRecord.chiefComplaint}</p>
                    </>
                  )}
                  {report.medicalRecord.treatmentPlan && (
                    <>
                      <h2>Plano terapêutico</h2>
                      <p>{report.medicalRecord.treatmentPlan}</p>
                    </>
                  )}
                  {report.medicalRecord.evolution && (
                    <>
                      <h2>Resumo da evolução</h2>
                      <p>{report.medicalRecord.evolution}</p>
                    </>
                  )}
                  {!!report.goals.length && (
                    <>
                      <h2>Objetivos terapêuticos</h2>
                      <table>
                        <thead><tr><th>Objetivo</th><th>Indicador</th><th>Situação</th><th>Meta</th></tr></thead>
                        <tbody>
                          {report.goals.map((goal) => (
                            <tr key={goal.id}>
                              <td>{goal.description}</td>
                              <td>{goal.indicator || "—"}</td>
                              <td>{goal.status}</td>
                              <td>{goal.targetValue ?? "—"} {goal.unit}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </>
                  )}
                  {!!report.milestones.length && (
                    <>
                      <h2>Marcos</h2>
                      {report.milestones.map((milestone, index) => (
                        <p key={`${milestone.date}-${index}`}>
                          <strong>{milestone.date} — {milestone.title}</strong>
                          <br />{milestone.description}
                        </p>
                      ))}
                    </>
                  )}
                  {!!report.sessions.length && (
                    <>
                      <h2>Evolução cronológica selecionada</h2>
                      {report.sessions.map((session) => (
                        <div key={session.id} className="card" style={{ marginTop: 10 }}>
                          <strong>{new Date(session.date).toLocaleDateString("pt-BR")}</strong>
                          {session.summary && <p>{session.summary}</p>}
                          {session.interventions && <p><b>Intervenções:</b> {session.interventions}</p>}
                          {session.observations && <p><b>Observações:</b> {session.observations}</p>}
                          {session.plan && <p><b>Encaminhamentos:</b> {session.plan}</p>}
                          {(session.customFields || []).map((field) => (
                            <p key={field.key}><b>{field.label}:</b> {field.value}</p>
                          ))}
                        </div>
                      ))}
                    </>
                  )}
                  {!!report.anamneses?.length && (
                    <>
                      <h2>Anamneses disponíveis</h2>
                      <p>{report.anamneses.length} registro(s) — conteúdo não incluído por padrão.</p>
                    </>
                  )}
                </>
              )}
              {type === "evolution" && (
                <>
                  <h1>Evolução por período</h1>
                  <p className="muted">{report.patientName} · {report.from} a {report.to}</p>
                  {report.sessions.map((session) => (
                    <div key={session.id} className="card" style={{ marginTop: 12 }}>
                      <strong>{new Date(session.date).toLocaleDateString("pt-BR")}</strong>
                      <p>{session.summary}</p>
                      {session.interventions && <p><b>Intervenções:</b> {session.interventions}</p>}
                      {session.observations && <p><b>Observações:</b> {session.observations}</p>}
                      {session.plan && <p><b>Tarefas e próximos passos:</b> {session.plan}</p>}
                    </div>
                  ))}
                  {!!report.reviews.length && (
                    <>
                      <h2>Objetivos revisados</h2>
                      {report.reviews.map((review, index) => (
                        <p key={`${review.date}-${index}`}>
                          <strong>{review.goal}</strong> — {review.date}:{" "}
                          {review.value} {review.unit} ({review.indicator || "indicador"})
                          {review.note && <><br />{review.note}</>}
                        </p>
                      ))}
                    </>
                  )}
                  {!report.sessions.length && !report.reviews.length && (
                    <p>Nenhum registro no período selecionado.</p>
                  )}
                </>
              )}
              {type === "anamnesis" && (
                <>
                  <h1>Anamnese</h1>
                  <p className="muted">{report.patientName}</p>
                  {report.records.map((record) => (
                    <div key={record.id}>
                      <h2>{record.templateName}</h2>
                      <p className="muted">
                        Atualizada em {new Date(record.updatedAt).toLocaleString("pt-BR")}
                        <br />
                        Responsável: {report.responsible}
                      </p>
                      {record.sections
                        .filter((section) => includeEmpty || section.answer.trim())
                        .map((section, index) => (
                          <div key={`${section.title}-${index}`} style={{ marginTop: 16 }}>
                            <strong>{section.title}</strong>
                            <p className="muted">{section.prompt}</p>
                            <p>{section.answer || "________________________________________"}</p>
                          </div>
                        ))}
                    </div>
                  ))}
                  {!report.records.length && <p>Nenhuma anamnese encontrada.</p>}
                </>
              )}
              {type === "consultory" && (
                <>
                  <h1>Relatório do consultório</h1>
                  <p className="muted">{report.month}</p>
                  <div className="grid">
                    <div className="card">Novos pacientes<strong>{report.totals.newPatients}</strong></div>
                    <div className="card">Ativos<strong>{report.totals.active}</strong></div>
                    <div className="card">Arquivados<strong>{report.totals.archived}</strong></div>
                    <div className="card">Ausência prolongada<strong>{report.totals.absent}</strong></div>
                    <div className="card">Receita prevista<strong>{money(report.totals.revenueForecast)}</strong></div>
                  </div>
                  <table>
                    <thead><tr><th>Paciente</th><th>Status</th><th>Sessões</th><th>Frequência média</th><th>Tempo de acompanhamento</th><th>Alerta</th></tr></thead>
                    <tbody>
                      {report.patients.map((patient) => (
                        <tr key={patient.id}>
                          <td>{patient.name}</td>
                          <td>{patient.status}</td>
                          <td>{patient.sessions}</td>
                          <td>{patient.frequencyDays ? `${patient.frequencyDays} dias` : "—"}</td>
                          <td>{patient.durationDays} dias</td>
                          <td>{patient.absent ? "Sem sessão há mais de 30 dias" : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!!report.packages.length && (
                    <>
                      <h2>Pacotes próximos do fim</h2>
                      {report.packages.map((item) => (
                        <p key={item.id}>{item.patientName} — {item.name}: {item.remaining} restante(s)</p>
                      ))}
                    </>
                  )}
                </>
              )}
              {type === "fiscal" && (
                <>
                  <h1>Exportação fiscal básica</h1>
                  <p>
                    O CSV inclui lançamentos financeiros de {month}, com data,
                    paciente, tipo, valor, situação, forma de pagamento e número
                    de recibo.
                  </p>
                  <p className="muted">
                    Este arquivo não substitui nota fiscal, sistema contábil ou
                    obrigações fiscais do consultório.
                  </p>
                </>
              )}
              <hr className="my-6 border-[#eee7ef]" />
              {(report.professional?.name || profile.name) && (
                <p className="text-xs text-[#777]">
                  {report.professional?.name || profile.name}
                  {(report.professional?.registration || profile.registration) &&
                    ` · ${(report.professional?.registration || profile.registration)}`}
                  {(report.professional?.document || profile.document) &&
                    ` · ${(report.professional?.document || profile.document)}`}
                  <br />
                  {report.professional?.address || profile.address}
                </p>
              )}
              <p className="mt-2 text-[10px] text-[#999]">
                Gerado pelo Psymple em {new Date(report.generatedAt || report.issuedAt).toLocaleString("pt-BR")}.
              </p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
