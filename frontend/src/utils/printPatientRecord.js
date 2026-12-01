import { apiRequest } from "../lib/api";

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function paragraphs(value) {
  if (!value) return '<p class="empty">Não informado.</p>';
  return escapeHtml(value).replaceAll("\n", "<br>");
}

function formatDate(value) {
  if (!value) return "Não informado";
  const date =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T12:00:00`)
      : new Date(value);
  if (Number.isNaN(date.getTime())) return "Não informado";
  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function section(title, content) {
  return `<section><h2>${escapeHtml(title)}</h2>${content}</section>`;
}

export async function printPatientRecord(patient, getToken) {
  const printWindow = window.open("", "_blank", "width=900,height=1100");
  if (!printWindow) {
    throw new Error("Permita pop-ups para visualizar a impressão do prontuário.");
  }
  printWindow.document.write(
    "<!doctype html><html lang=\"pt-BR\"><head><meta charset=\"utf-8\"><title>Preparando prontuário</title></head><body><p style=\"font-family:Arial;padding:30px\">Preparando prontuário...</p></body></html>",
  );
  printWindow.document.close();

  const include = [
    "basic",
    "complaint",
    "plan",
    "evolution-summary",
    "goals",
    "milestones",
    "all-evolution",
    "interventions",
    "observations",
    "next-steps",
    "custom-fields",
    "anamnesis",
  ].join(",");
  let report;
  try {
    report = await apiRequest(
      `/reports/patient/${patient.id}?include=${include}`,
      getToken,
    );
  } catch (error) {
    printWindow.close();
    throw error;
  }

  const professionalLines = [
    report.professional?.name,
    report.professional?.registration,
    report.professional?.document,
    report.professional?.address,
  ].filter(Boolean);
  const generatedAt = formatDate(report.generatedAt);
  const identification = `
    <div class="identification">
      <div><span>Paciente</span><strong>${escapeHtml(patient.name)}</strong></div>
      <div><span>Idade</span><strong>${escapeHtml(patient.age)} anos</strong></div>
      <div><span>CPF</span><strong>${escapeHtml(patient.cpf || "Não informado")}</strong></div>
      <div><span>Modalidade</span><strong>${escapeHtml(patient.modality)}</strong></div>
      <div><span>Telefone</span><strong>${escapeHtml(patient.phone || "Não informado")}</strong></div>
      <div><span>E-mail</span><strong>${escapeHtml(patient.email || "Não informado")}</strong></div>
    </div>`;
  const generalRecord = section(
    "1. Registro clínico geral",
    `
      <h3>Queixa principal e motivo do acompanhamento</h3>
      <div class="text">${paragraphs(report.medicalRecord?.chiefComplaint)}</div>
      <h3>Evolução e intervenções gerais</h3>
      <div class="text">${paragraphs(report.medicalRecord?.evolution)}</div>
      <h3>Plano terapêutico e próximos passos</h3>
      <div class="text">${paragraphs(report.medicalRecord?.treatmentPlan)}</div>
    `,
  );
  const goals = section(
    "2. Objetivos terapêuticos",
    report.goals?.length
      ? report.goals
          .map(
            (goal) => `
              <article class="item">
                <div class="item-heading">
                  <strong>${escapeHtml(goal.description || "Objetivo sem descrição")}</strong>
                  <span class="tag">${escapeHtml(goal.status)}</span>
                </div>
                <p><b>Indicador:</b> ${escapeHtml(goal.indicator || "Não informado")}</p>
                <p><b>Referência:</b> ${escapeHtml(goal.baseline ?? "—")} · <b>Meta:</b> ${escapeHtml(goal.targetValue ?? "—")} ${escapeHtml(goal.unit || "")}</p>
                <p><b>Revisão prevista:</b> ${formatDate(goal.targetDate)}</p>
                ${
                  goal.reviews?.length
                    ? `<div class="reviews">${goal.reviews
                        .map(
                          (review) =>
                            `<p>${formatDate(review.date)}: ${escapeHtml(review.value)} ${escapeHtml(goal.unit || "")}${review.note ? ` — ${escapeHtml(review.note)}` : ""}</p>`,
                        )
                        .join("")}</div>`
                    : ""
                }
              </article>`,
          )
          .join("")
      : '<p class="empty">Nenhum objetivo registrado.</p>',
  );
  const milestones = section(
    "3. Marcos do acompanhamento",
    report.milestones?.length
      ? `<ul>${report.milestones
          .map(
            (milestone) =>
              `<li><strong>${formatDate(milestone.date)} — ${escapeHtml(milestone.title)}</strong><div>${paragraphs(milestone.description)}</div></li>`,
          )
          .join("")}</ul>`
      : '<p class="empty">Nenhum marco registrado.</p>',
  );
  const anamneses = section(
    "4. Anamnese",
    report.anamneses?.length
      ? report.anamneses
          .map(
            (record) => `
              <article class="item">
                <h3>${escapeHtml(record.templateName)}</h3>
                <p class="muted">Atualizada em ${formatDate(record.updatedAt)}</p>
                ${record.sections
                  .map(
                    (item) => `
                      <h4>${escapeHtml(item.title)}</h4>
                      <div class="text">${paragraphs(item.answer)}</div>`,
                  )
                  .join("")}
              </article>`,
          )
          .join("")
      : '<p class="empty">Nenhuma anamnese registrada.</p>',
  );
  const sessions = section(
    "5. Evolução por sessão",
    report.sessions?.length
      ? report.sessions
          .map(
            (session) => `
              <article class="item session">
                <div class="item-heading">
                  <strong>Sessão de ${formatDate(session.date)}</strong>
                </div>
                <h4>Resumo</h4><div class="text">${paragraphs(session.summary)}</div>
                <h4>Intervenções</h4><div class="text">${paragraphs(session.interventions)}</div>
                <h4>Observações</h4><div class="text">${paragraphs(session.observations)}</div>
                <h4>Próximos passos</h4><div class="text">${paragraphs(session.plan)}</div>
                ${(session.customFields || [])
                  .map(
                    (field) =>
                      `<h4>${escapeHtml(field.label)}</h4><div class="text">${paragraphs(field.value)}</div>`,
                  )
                  .join("")}
              </article>`,
          )
          .join("")
      : '<p class="empty">Nenhuma sessão registrada.</p>',
  );

  printWindow.document.write(`<!doctype html>
    <html lang="pt-BR">
      <head>
        <meta charset="utf-8">
        <title>Prontuário de ${escapeHtml(patient.name)}</title>
        <style>
          *{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#302833;margin:0;font-size:12px;line-height:1.55}
          .page{padding:20mm 18mm 22mm}.header{border-bottom:2px solid #765b78;padding-bottom:12px}
          .brand{font-size:12px;font-weight:700;letter-spacing:1.3px;color:#765b78;text-transform:uppercase}
          .professional{margin-top:5px;color:#766579;font-size:10px;white-space:pre-line}
          h1{text-align:center;font-size:22px;margin:28px 0 5px} .subtitle{text-align:center;color:#766579;margin:0 0 22px}
          h2{font-size:16px;color:#59475c;margin:25px 0 11px;border-bottom:1px solid #e6d9e8;padding-bottom:5px}
          h3{font-size:13px;margin:16px 0 5px;color:#453748}h4{font-size:11px;margin:13px 0 3px;color:#766579}
          .identification{display:grid;grid-template-columns:repeat(2,1fr);gap:9px 18px;border:1px solid #e6d9e8;padding:14px}
          .identification span{display:block;color:#8b7b8e;font-size:9px;text-transform:uppercase;letter-spacing:.7px}.identification strong{font-size:12px}
          .text{white-space:normal}.item{border:1px solid #e8dfea;border-radius:8px;padding:12px;margin:10px 0;break-inside:avoid-page}
          .session{break-inside:auto}.item-heading{display:flex;justify-content:space-between;gap:12px}.tag{font-size:9px;color:#765b78;background:#f3eaf4;border-radius:10px;padding:3px 7px}
          .reviews{margin-top:8px;padding-left:10px;border-left:2px solid #e6d9e8}.muted,.empty{color:#877b89;font-size:10px}.empty{font-style:italic}
          ul{padding-left:20px}li{margin:7px 0}.signature{margin:45px auto 0;width:65%;border-top:1px solid #4a3c4c;text-align:center;padding-top:7px;font-size:10px}
          .footer{margin-top:30px;padding-top:10px;border-top:1px solid #ddd;color:#877b89;font-size:9px;text-align:center}
          @page{size:A4;margin:0}
        </style>
      </head>
      <body>
        <main class="page">
          <header class="header">
            <div class="brand">Psymple · Prontuário clínico</div>
            ${professionalLines.length ? `<div class="professional">${professionalLines.map(escapeHtml).join("<br>")}</div>` : ""}
          </header>
          <h1>Prontuário do paciente</h1>
          <p class="subtitle">Gerado em ${generatedAt}</p>
          ${identification}
          ${generalRecord}
          ${goals}
          ${milestones}
          ${anamneses}
          ${sessions}
          <div class="signature">${escapeHtml(report.professional?.name || "Assinatura do(a) profissional")}<br>${escapeHtml(report.professional?.registration || "")}</div>
          <p class="footer">Documento confidencial. Uso restrito ao profissional responsável e às hipóteses legais aplicáveis.</p>
        </main>
        <script>window.addEventListener('load', () => window.print());</script>
      </body>
    </html>`);
  printWindow.document.close();
}
