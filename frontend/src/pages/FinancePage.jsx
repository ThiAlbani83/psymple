import { useAuth } from "@clerk/react";
import { useCallback, useEffect, useState } from "react";
import {
  FaCheck,
  FaFileInvoiceDollar,
  FaPlus,
  FaPrint,
  FaWallet,
  FaTrash,
  FaPen,
  FaBoxArchive,
  FaChevronDown,
} from "react-icons/fa6";
import { apiRequest } from "../lib/api";
import { usePatients } from "../hooks/usePatients";

const currency = (value) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value || 0));

const today = () => new Date().toISOString().slice(0, 10);
const monthLabel = (value) =>
  new Date(`${value}-01T12:00:00`).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
const shortDate = (value) =>
  new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  });
const escapeHtml = (value) =>
  String(value || "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );

export default function FinancePage() {
  const { getToken } = useAuth();
  const { patients } = usePatients();
  const [data, setData] = useState(null);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [showPackageForm, setShowPackageForm] = useState(false);
  const [editingPackageId, setEditingPackageId] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingPix, setIsSavingPix] = useState(false);
  const [pixSaved, setPixSaved] = useState(false);
  const [error, setError] = useState("");
  const [packageDraft, setPackageDraft] = useState({
    patientId: "",
    name: "Pacote mensal",
    sessionsTotal: 4,
    totalAmount: "",
    paidAmount: 0,
    purchasedAt: today(),
    validUntil: "",
  });
  const [pix, setPix] = useState({ key: "", recipientName: "" });

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await apiRequest(`/finance?month=${month}`, getToken));
    } catch (requestError) {
      setError(requestError.message);
    }
  }, [getToken, month]);

  useEffect(() => {
    let isActive = true;
    apiRequest(`/finance?month=${month}`, getToken)
      .then((result) => {
        if (isActive) {
          setData(result);
          setPix(result.pix || { key: "", recipientName: "" });
          setError("");
        }
      })
      .catch((requestError) => {
        if (isActive) setError(requestError.message);
      });
    return () => {
      isActive = false;
    };
  }, [getToken, month]);

  const savePix = async (event) => {
    event.preventDefault();
    setIsSavingPix(true);
    setError("");
    try {
      const saved = await apiRequest("/finance/settings", getToken, {
        method: "PATCH",
        body: JSON.stringify({
          pixKey: pix.key,
          pixRecipientName: pix.recipientName,
        }),
      });
      setPix(saved);
      window.dispatchEvent(new Event("psych-alerts-refresh"));
      setPixSaved(true);
      window.setTimeout(() => setPixSaved(false), 2500);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSavingPix(false);
    }
  };

  const deleteEntry = async (entry) => {
    const confirmed = window.confirm(
      `Excluir "${entry.description}" no valor de ${currency(entry.amount)}?\n\nEsta ação não pode ser desfeita.`,
    );
    if (!confirmed) return;
    setIsSaving(true);
    setError("");
    try {
      await apiRequest(`/finance/entries/${entry.id}`, getToken, {
        method: "DELETE",
      });
      await load();
      window.dispatchEvent(new Event("psych-alerts-refresh"));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const createPackage = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    try {
      await apiRequest(
        `/finance/packages${editingPackageId ? `/${editingPackageId}` : ""}`,
        getToken,
        {
        method: editingPackageId ? "PATCH" : "POST",
        body: JSON.stringify(packageDraft),
        },
      );
      setShowPackageForm(false);
      setEditingPackageId("");
      setPackageDraft((current) => ({ ...current, totalAmount: "" }));
      await load();
      window.dispatchEvent(new Event("psych-alerts-refresh"));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const editPackage = (item) => {
    setPackageDraft({
      patientId: item.patientId,
      name: item.name,
      sessionsTotal: item.sessionsTotal,
      totalAmount: item.totalAmount,
      paidAmount: item.paidAmount,
      purchasedAt: item.purchasedAt,
      validUntil: item.validUntil || "",
    });
    setEditingPackageId(item.id);
    setShowPackageForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deletePackage = async (item) => {
    if (
      !window.confirm(
        `Excluir o pacote "${item.name}"?\n\nIsso só é permitido quando não existem agendamentos vinculados.`,
      )
    ) {
      return;
    }
    setIsSaving(true);
    setError("");
    try {
      await apiRequest(`/finance/packages/${item.id}`, getToken, {
        method: "DELETE",
      });
      await load();
      window.dispatchEvent(new Event("psych-alerts-refresh"));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const updateEntry = async (entry, status) => {
    const paymentMethod =
      status === "paid"
        ? window.prompt("Forma de pagamento", entry.paymentMethod || "Pix")
        : entry.paymentMethod;
    if (status === "paid" && paymentMethod === null) return;
    setIsSaving(true);
    setError("");
    try {
      const saved = await apiRequest(`/finance/entries/${entry.id}`, getToken, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          paymentMethod,
        }),
      });
      setData((current) => ({
        ...current,
        entries: current.entries.map((item) =>
          item.id === saved.id ? saved : item,
        ),
      }));
      await load();
      window.dispatchEvent(new Event("psych-alerts-refresh"));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const printReceipt = async (entry) => {
    setError("");
    try {
      const receipt = await apiRequest(
        `/finance/receipt/${entry.id}`,
        getToken,
      );
      const popup = window.open("", "_blank", "width=720,height=800");
      if (!popup) throw new Error("Permita pop-ups para gerar o recibo.");
      popup.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Recibo ${escapeHtml(receipt.receiptNumber)}</title><style>body{font-family:Arial,sans-serif;color:#3e3141;padding:48px}.box{border:1px solid #ddd;border-radius:16px;padding:32px}.value{font-size:28px;font-weight:700;margin:24px 0}.muted{color:#777;font-size:13px}</style></head><body><div class="box"><h1>Recibo de pagamento</h1><p class="muted">${escapeHtml(receipt.receiptNumber)}</p><p>Recebemos de <strong>${escapeHtml(receipt.patient)}</strong> o valor de:</p><p class="value">${currency(receipt.amount)}</p><p>Referente a: ${escapeHtml(receipt.description)}</p><p>Forma de pagamento: ${escapeHtml(receipt.paymentMethod || "Não informada")}</p><p>Emissão: ${new Date(receipt.issuedAt).toLocaleString("pt-BR")}</p><hr><p class="muted">Documento gerado pelo Psymple.</p></div><script>window.print()</script></body></html>`);
      popup.document.close();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const patientName = (id) =>
    patients.find((patient) => patient.id === id)?.name || "Paciente";
  const activePackages = (data?.packages || []).filter(
    (item) => item.status !== "completed",
  );
  const archivedPackages = (data?.packages || []).filter(
    (item) => item.status === "completed",
  );

  return (
    <main className="h-screen min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-5 py-7 sm:px-8 sm:py-9">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#3e3141] sm:text-[30px]">
              Financeiro
            </h1>
            <p className="mt-1 text-sm text-[#877b89]">
              Pagamentos, pacotes e previsão do consultório.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="month"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              className="h-11 rounded-xl border border-[#eee7ef] bg-white px-3 text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPackageForm((current) => !current)}
              className="flex h-11 items-center gap-2 rounded-xl bg-[#684d6c] px-4 text-sm font-semibold text-white"
            >
              <FaPlus aria-hidden="true" className="text-xs" />
              Novo pacote
            </button>
          </div>
        </header>

        {error && (
          <p role="alert" className="mt-5 rounded-xl bg-[#fff3f0] p-3 text-sm text-[#9a574f]">
            {error}
          </p>
        )}

        <form
          onSubmit={savePix}
          className="mt-7 rounded-2xl border border-[#e4eadf] bg-[#f7fbf7] p-5"
        >
          <div className="mb-4">
            <p className="text-sm font-semibold text-[#526b55]">
              Configuração Pix
            </p>
            <p className="mt-1 text-xs text-[#879485]">
              A chave será incluída apenas nos lembretes com pagamento pendente.
            </p>
          </div>
          <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(200px,0.55fr)_140px]">
            <label className="text-sm font-medium text-[#665866]">
              Chave Pix
              <input
                value={pix.key}
                onChange={(event) => {
                  setPix((current) => ({ ...current, key: event.target.value }));
                  setPixSaved(false);
                }}
                maxLength={300}
                placeholder="Telefone, e-mail, CPF, CNPJ ou chave aleatória"
                className="mt-2 h-11 w-full rounded-xl border border-[#dfe7dd] bg-white px-3.5 text-sm outline-none focus:border-[#94ad91]"
              />
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Nome do titular
              <input
                value={pix.recipientName}
                onChange={(event) => {
                  setPix((current) => ({
                    ...current,
                    recipientName: event.target.value,
                  }));
                  setPixSaved(false);
                }}
                maxLength={120}
                placeholder="Opcional"
                className="mt-2 h-11 w-full rounded-xl border border-[#dfe7dd] bg-white px-3.5 text-sm outline-none focus:border-[#94ad91]"
              />
            </label>
            <button
              type="submit"
              disabled={isSavingPix}
              className="h-11 self-start rounded-xl bg-[#63816a] px-5 text-sm font-semibold text-white disabled:opacity-60 md:mt-7.5"
            >
              {isSavingPix ? "Salvando..." : pixSaved ? "Salvo" : "Salvar Pix"}
            </button>
          </div>
        </form>

        {showPackageForm && (
          <form
            onSubmit={createPackage}
            className="mt-7 grid gap-4 rounded-2xl border border-[#eee7ef] bg-white p-5 md:grid-cols-3"
          >
            <label className="text-sm font-medium text-[#665866] md:col-span-2">
              Paciente
              <select
                required
                value={packageDraft.patientId}
                onChange={(event) =>
                  setPackageDraft((current) => ({
                    ...current,
                    patientId: event.target.value,
                  }))
                }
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
            <label className="text-sm font-medium text-[#665866]">
              Nome
              <input
                value={packageDraft.name}
                onChange={(event) =>
                  setPackageDraft((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Sessões
              <input
                type="number"
                min="1"
                value={packageDraft.sessionsTotal}
                onChange={(event) =>
                  setPackageDraft((current) => ({
                    ...current,
                    sessionsTotal: event.target.value,
                  }))
                }
                className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Valor total
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={packageDraft.totalAmount}
                onChange={(event) =>
                  setPackageDraft((current) => ({
                    ...current,
                    totalAmount: event.target.value,
                  }))
                }
                className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Já recebido
              <input
                type="number"
                min="0"
                step="0.01"
                value={packageDraft.paidAmount}
                onChange={(event) =>
                  setPackageDraft((current) => ({
                    ...current,
                    paidAmount: event.target.value,
                  }))
                }
                className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Compra
              <input
                type="date"
                value={packageDraft.purchasedAt}
                onChange={(event) =>
                  setPackageDraft((current) => ({
                    ...current,
                    purchasedAt: event.target.value,
                  }))
                }
                className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Validade opcional
              <input
                type="date"
                value={packageDraft.validUntil}
                onChange={(event) =>
                  setPackageDraft((current) => ({
                    ...current,
                    validUntil: event.target.value,
                  }))
                }
                className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] px-3 text-sm"
              />
            </label>
            <div className="flex items-end justify-end md:col-span-3">
              <button
                type="submit"
                disabled={isSaving}
                className="h-11 rounded-xl bg-[#684d6c] px-5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {editingPackageId ? "Atualizar pacote" : "Salvar pacote"}
              </button>
              {editingPackageId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingPackageId("");
                    setShowPackageForm(false);
                  }}
                  className="h-11 rounded-xl border border-[#eee7ef] px-4 text-sm font-semibold text-[#765b78]"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        )}

        <section className="mt-7 grid gap-4 sm:grid-cols-3">
          {[
            ["Recebido", data?.received, FaCheck, "bg-[#edf5ef] text-[#63816a]"],
            ["Pendente", data?.pending, FaWallet, "bg-[#fbf0e4] text-[#9a744d]"],
            ["Previsão do mês", data?.forecast, FaFileInvoiceDollar, "bg-[#edf2fa] text-[#6b7f9f]"],
          ].map(([label, value, Icon, color]) => (
            <article key={label} className="rounded-2xl border border-[#f0eaf1] bg-white p-5">
              <span className={`flex size-10 items-center justify-center rounded-xl ${color}`}>
                <Icon aria-hidden="true" />
              </span>
              <p className="mt-4 text-xs text-[#958896]">{label}</p>
              <p className="mt-1 text-2xl font-semibold text-[#453748]">
                {data ? currency(value) : "—"}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-7 overflow-hidden rounded-2xl border border-[#f0eaf1] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0eaf1] bg-[#fcfafc] px-5 py-3">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-semibold text-[#453748]">
                Lançamentos
              </h2>
              <span className="rounded-full bg-[#f0e6f2] px-2.5 py-1 text-[10px] font-semibold capitalize text-[#765b78]">
                {monthLabel(month)}
              </span>
            </div>
            <p className="text-xs text-[#958896]">
              {data?.entries?.length || 0}{" "}
              {(data?.entries?.length || 0) === 1 ? "lançamento" : "lançamentos"}
            </p>
          </div>
          <div className="divide-y divide-[#f3eef3]">
            {(data?.entries || []).map((entry) => (
              <article
                key={entry.id}
                className="grid items-center gap-x-3 gap-y-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_100px_112px_auto] sm:px-5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#4a3c4c]">
                    {entry.description}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#958896]">
                    {patientName(entry.patientId)} · venc. {shortDate(entry.dueDate)}
                  </p>
                </div>
                <p className="text-sm font-semibold tabular-nums text-[#453748] sm:text-right">
                  {currency(entry.amount)}
                </p>
                <select
                  value={entry.status}
                  disabled={isSaving}
                  onChange={(event) => updateEntry(entry, event.target.value)}
                  className={`h-8 w-full rounded-lg border px-2 text-[11px] font-semibold outline-none ${
                    entry.status === "paid"
                      ? "border-[#d9e8da] bg-[#f3f8f4] text-[#63816a]"
                      : entry.status === "waived"
                        ? "border-[#e6dfe7] bg-[#f7f4f7] text-[#837383]"
                        : "border-[#eadccf] bg-[#fff9f2] text-[#9a744d]"
                  }`}
                >
                  <option value="pending">Pendente</option>
                  <option value="paid">Pago</option>
                  <option value="waived">Isento</option>
                </select>
                <div className="flex justify-end">
                  {entry.status === "paid" ? (
                    <button
                      type="button"
                      onClick={() => printReceipt(entry)}
                      className="flex h-8 items-center gap-1.5 rounded-lg border border-[#eee7ef] px-2.5 text-[11px] font-semibold text-[#765b78]"
                    >
                      <FaPrint aria-hidden="true" />
                      <span className="hidden lg:inline">Recibo</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => deleteEntry(entry)}
                      disabled={isSaving}
                      aria-label={`Excluir lançamento ${entry.description}`}
                      className="flex size-8 items-center justify-center rounded-lg text-[#a38da5] transition hover:bg-[#fff3f0] hover:text-[#9a574f]"
                    >
                      <FaTrash aria-hidden="true" className="text-xs" />
                    </button>
                  )}
                </div>
              </article>
            ))}
            {!data?.entries?.length && (
              <p className="px-5 py-8 text-center text-sm text-[#958896]">
                Nenhum lançamento em {monthLabel(month)}.
              </p>
            )}
          </div>
        </section>

        <section className="mt-7 grid gap-4 md:grid-cols-2">
          {activePackages.map((item) => (
            <article key={item.id} className="rounded-2xl border border-[#f0eaf1] bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#4a3c4c]">
                    {item.name}
                  </p>
                  <p className="mt-1 text-xs text-[#958896]">
                    {patientName(item.patientId)}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    item.status === "expired"
                      ? "bg-[#fbf0e4] text-[#9a744d]"
                      : "bg-[#edf5ef] text-[#63816a]"
                  }`}
                >
                  {item.status === "expired"
                    ? "Expirado"
                    : `${item.sessionsTotal - item.sessionsUsed} restantes`}
                </span>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#f0eaf1]">
                <span
                  className="block h-full rounded-full bg-[#9e78a2]"
                  style={{
                    width: `${(item.sessionsUsed / item.sessionsTotal) * 100}%`,
                  }}
                />
              </div>
              <div className="mt-3 flex justify-between text-xs text-[#877b89]">
                <span>{item.sessionsUsed}/{item.sessionsTotal} sessões</span>
                <span>{currency(item.paidAmount)} / {currency(item.totalAmount)}</span>
              </div>
              <div className="mt-4 flex justify-end gap-2 border-t border-[#f3eef3] pt-3">
                <button
                  type="button"
                  onClick={() => editPackage(item)}
                  className="flex h-9 items-center gap-2 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78]"
                >
                  <FaPen aria-hidden="true" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => deletePackage(item)}
                  disabled={isSaving}
                  aria-label={`Excluir pacote ${item.name}`}
                  className="flex size-9 items-center justify-center rounded-lg text-[#a38da5] hover:bg-[#fff3f0] hover:text-[#9a574f]"
                >
                  <FaTrash aria-hidden="true" className="text-xs" />
                </button>
              </div>
            </article>
          ))}
          {!activePackages.length && (
            <p className="rounded-2xl border border-dashed border-[#e6d9e8] px-5 py-8 text-center text-sm text-[#958896] md:col-span-2">
              Nenhum pacote ativo.
            </p>
          )}
        </section>

        {!!archivedPackages.length && (
          <details className="group mt-5 rounded-2xl border border-[#e6e0e7] bg-[#f9f7f9]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
              <span className="flex items-center gap-2 text-sm font-semibold text-[#665866]">
                <FaBoxArchive aria-hidden="true" className="text-[#958896]" />
                Pacotes arquivados
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px]">
                  {archivedPackages.length}
                </span>
              </span>
              <FaChevronDown
                aria-hidden="true"
                className="text-xs text-[#958896] transition group-open:rotate-180"
              />
            </summary>
            <div className="grid gap-3 border-t border-[#e8e2e8] p-4 md:grid-cols-2">
              {archivedPackages.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-[#e8e2e8] bg-white px-4 py-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#665866]">
                        {item.name}
                      </p>
                      <p className="mt-1 text-xs text-[#958896]">
                        {patientName(item.patientId)} · {item.sessionsUsed}/
                        {item.sessionsTotal} sessões
                      </p>
                    </div>
                    <span className="rounded-full bg-[#f2eff2] px-2.5 py-1 text-[10px] font-semibold text-[#837383]">
                      Concluído
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 text-xs text-[#877b89]">
                    <span>
                      {currency(item.paidAmount)} de {currency(item.totalAmount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => editPackage(item)}
                      className="font-semibold text-[#765b78]"
                    >
                      Ver e editar
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </details>
        )}
      </div>
    </main>
  );
}
