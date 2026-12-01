import { useAuth } from "@clerk/react";
import { useEffect, useState } from "react";
import {
  FaArrowDown,
  FaCircleCheck,
  FaFileSignature,
  FaPrint,
  FaTrash,
} from "react-icons/fa6";
import { apiRequest } from "../../lib/api";

const defaultTemplate = `CONTRATO TERAPÊUTICO

1. PARTES E OBJETO
O presente contrato formaliza a prestação de serviços psicológicos, conforme os dados identificados no sistema e as informações complementares revisadas pelo profissional responsável.

2. ATENDIMENTO
Modalidade:
Frequência e duração:
Objetivos gerais:

3. HORÁRIOS, FALTAS E CANCELAMENTOS
As condições de agendamento, tolerância de atraso, remarcação, ausência e cobrança de cancelamento devem ser informadas ao paciente pelo profissional.

4. HONORÁRIOS
Valor e forma de pagamento:
Data ou periodicidade do pagamento:

5. SIGILO E DADOS
O atendimento está sujeito ao sigilo profissional, ressalvadas as hipóteses previstas em lei e nas normas profissionais aplicáveis. Os registros necessários poderão ser mantidos conforme as obrigações legais e profissionais.

6. COMUNICAÇÃO
Canais autorizados:
Limitações dos canais de mensagem:
Este contrato não transforma mensagens em canal de emergência.

7. MODALIDADE ONLINE
Quando aplicável, paciente e profissional reconhecem os limites técnicos, de privacidade e contingência do atendimento online.

8. ENCERRAMENTO
O acompanhamento poderá ser encerrado pelo paciente ou pelo profissional, respeitadas as orientações técnicas, comunicação adequada e obrigações já assumidas.

9. CIÊNCIA
As partes declaram que puderam fazer perguntas, compreenderam as condições e identificaram os dados profissionais antes da assinatura.`;

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    reader.readAsDataURL(file);
  });
}

function printContract(contract) {
  const popup = window.open("", "_blank", "width=820,height=1000");
  if (!popup) throw new Error("Permita pop-ups para visualizar o contrato.");
  const signatures = contract.signatures
    .map((signature) => {
      const label =
        signature.role === "professional"
          ? "Profissional"
          : signature.role === "guardian"
            ? "Responsável legal"
            : "Paciente";
      return `<div class="signature">${escapeHtml(signature.fullName)}<span>${label} · ${signature.method === "presential" ? "Assinatura presencial" : "Assinatura eletrônica simples"} · ${new Date(signature.signedAt).toLocaleDateString("pt-BR")}</span></div>`;
    })
    .join("");
  popup.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escapeHtml(contract.title)}</title><style>body{font-family:Arial,sans-serif;color:#302833;margin:0}.page{box-sizing:border-box;min-height:297mm;padding:20mm 22mm}.header{border-bottom:2px solid #765b78;padding-bottom:12px}.brand{font-size:11px;color:#765b78;font-weight:700;letter-spacing:1px}.professional{font-size:11px;color:#766579;margin-top:7px}h1{text-align:center;font-size:20px;margin:32px 0 8px}.version{text-align:center;font-size:11px;color:#766579}.content{white-space:pre-wrap;font-size:12px;line-height:1.75;margin-top:30px}.signatures{display:grid;grid-template-columns:1fr 1fr;gap:60px 40px;margin-top:70px}.signature{border-top:1px solid #4a3c4c;text-align:center;padding-top:8px;font-size:12px}.signature span{display:block;font-size:10px;color:#766579;margin-top:5px}.notice{margin-top:30px;font-size:9px;color:#766579;line-height:1.5}@page{size:A4;margin:0}</style></head><body><main class="page"><header class="header"><div class="brand">CONTRATO TERAPÊUTICO · VERSÃO ${contract.version}</div><div class="professional">${escapeHtml(contract.professionalName)}${contract.professionalRegistration ? ` · CRP/registro: ${escapeHtml(contract.professionalRegistration)}` : ""}</div></header><h1>${escapeHtml(contract.title)}</h1><p class="version">Paciente: ${escapeHtml(contract.patientName)}</p><div class="content">${escapeHtml(contract.content)}</div><div class="signatures">${signatures || '<div class="signature">Assinatura do(a) profissional</div><div class="signature">Assinatura do(a) paciente ou responsável legal</div>'}</div><p class="notice">${contract.signatureMethod === "presential" ? "O documento deve ser assinado fisicamente pelas partes e, depois da coleta, enviado pelo profissional na aba Contrato." : "O registro eletrônico simples realizado no Psymple comprova a manifestação registrada na plataforma, mas não deve ser descrito como assinatura ICP-Brasil ou qualificada."}</p></main><script>window.print()</script></body></html>`);
  popup.document.close();
}

export default function PatientContracts({ patient, patientId }) {
  const { getToken } = useAuth();
  const [contracts, setContracts] = useState([]);
  const [title, setTitle] = useState("Contrato de prestação de serviços psicológicos");
  const [content, setContent] = useState(defaultTemplate);
  const [issuedAt, setIssuedAt] = useState(
    () => new Date().toISOString().slice(0, 10),
  );
  const [signatureMethod, setSignatureMethod] = useState("electronic");
  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [signatureRole, setSignatureRole] = useState("professional");
  const [signatureName, setSignatureName] = useState("");
  const [signatureAcknowledged, setSignatureAcknowledged] = useState(false);
  const [selectedContractId, setSelectedContractId] = useState("");
  const [editingContractId, setEditingContractId] = useState("");
  const [signedFile, setSignedFile] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileCrp, setProfileCrp] = useState("");
  const [profileName, setProfileName] = useState("");

  useEffect(() => {
    let isActive = true;
    apiRequest(`/patients/${patientId}/contracts`, getToken)
      .then((data) => {
        if (isActive) {
          setContracts(data);
          setError("");
        }
      })
      .catch((requestError) => {
        if (isActive) setError(requestError.message);
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });
    return () => {
      isActive = false;
    };
  }, [getToken, patientId]);

  useEffect(() => {
    let isActive = true;
    apiRequest("/finance/professional-profile", getToken)
      .then((data) => {
        if (isActive) {
          setProfile(data);
          setProfileCrp(data.registration || "");
          setProfileName(data.name || "");
        }
      })
      .catch((requestError) => {
        if (isActive) setError(requestError.message);
      });
    return () => {
      isActive = false;
    };
  }, [getToken]);

  const saveProfessionalProfile = async () => {
    setIsSaving(true);
    setError("");
    try {
      const saved = await apiRequest(
        "/finance/professional-profile",
        getToken,
        {
          method: "PATCH",
          body: JSON.stringify({
            ...profile,
            name: profileName,
            registration: profileCrp,
          }),
        },
      );
      setProfile(saved);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const createContract = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    try {
      const saved = await apiRequest(`/patients/${patientId}/contracts`, getToken, {
        method: "POST",
        body: JSON.stringify({
          title,
          content,
          issuedAt,
          signatureMethod,
        }),
      });
      setContracts((current) => [saved, ...current]);
      setShowForm(false);
      setSelectedContractId(saved.id);
      setSignatureRole("professional");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const editContract = (contract) => {
    setEditingContractId(contract.id);
    setTitle(contract.title);
    setContent(contract.content);
    setIssuedAt(contract.issuedAt.slice(0, 10));
    setSignatureMethod(contract.signatureMethod || "electronic");
    setSelectedContractId("");
    setShowForm(true);
  };

  const saveContract = async (event) => {
    if (!editingContractId) {
      await createContract(event);
      return;
    }
    event.preventDefault();
    setIsSaving(true);
    setError("");
    try {
      const saved = await apiRequest(
        `/patients/${patientId}/contracts/${editingContractId}`,
        getToken,
        {
          method: "PATCH",
          body: JSON.stringify({
            title,
            content,
            issuedAt,
            signatureMethod,
          }),
        },
      );
      setContracts((current) =>
        current.map((item) => (item.id === saved.id ? saved : item)),
      );
      setShowForm(false);
      setEditingContractId("");
      setSelectedContractId(saved.id);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const correctSignedContract = (contract) => {
    setEditingContractId("");
    setTitle(`${contract.title} — corrigido`);
    setContent(contract.content);
    setIssuedAt(new Date().toISOString().slice(0, 10));
    setSignatureMethod(contract.signatureMethod || "electronic");
    setSelectedContractId("");
    setShowForm(true);
  };

  const signContract = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    try {
      const saved = await apiRequest(
        `/patients/${patientId}/contracts/${selectedContractId}/signatures`,
        getToken,
        {
          method: "POST",
          body: JSON.stringify({
            role: signatureRole,
            fullName: signatureName,
            acknowledged: signatureAcknowledged,
          }),
        },
      );
      setContracts((current) =>
        current.map((item) => (item.id === saved.id ? saved : item)),
      );
      setSignatureName("");
      setSignatureAcknowledged(false);
      if (saved.status === "signed") {
        setSelectedContractId("");
      } else if (signatureRole === "professional") {
        setSignatureRole(signerRole);
        setSignatureName(
          patient.isMinor
            ? patient.legalGuardian?.name || ""
            : patient.name,
        );
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const removeContract = async (contractId) => {
    if (!window.confirm("Excluir esta versão do contrato?")) return;
    setError("");
    try {
      await apiRequest(
        `/patients/${patientId}/contracts/${contractId}`,
        getToken,
        { method: "DELETE" },
      );
      setContracts((current) =>
        current.filter((item) => item.id !== contractId),
      );
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const uploadSignedDocument = async (event) => {
    event.preventDefault();
    if (!signedFile || !selectedContract) return;
    if (signedFile.size > 2 * 1024 * 1024) {
      setError("O documento assinado deve ter no máximo 2 MB.");
      return;
    }
    setIsSaving(true);
    setError("");
    try {
      const data = await readFile(signedFile);
      const saved = await apiRequest(
        `/patients/${patientId}/contracts/${selectedContract.id}/signed-document`,
        getToken,
        {
          method: "POST",
          body: JSON.stringify({
            name: signedFile.name,
            mimeType: signedFile.type,
            size: signedFile.size,
            data,
          }),
        },
      );
      setContracts((current) =>
        current.map((item) => (item.id === saved.id ? saved : item)),
      );
      setSignedFile(null);
      setSelectedContractId("");
      event.currentTarget.reset();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const downloadSignedDocument = async (contractId) => {
    setError("");
    try {
      const file = await apiRequest(
        `/patients/${patientId}/contracts/${contractId}/signed-document`,
        getToken,
      );
      const link = document.createElement("a");
      link.href = file.data;
      link.download = file.name;
      link.click();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const selectedContract = contracts.find(
    (contract) => contract.id === selectedContractId,
  );
  const signerRole = patient.isMinor ? "guardian" : "patient";
  const signerLabel = patient.isMinor ? "Responsável legal" : "Paciente";

  return (
    <div className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#453748]">
            Contrato terapêutico
          </h2>
          <p className="mt-1 text-xs leading-5 text-[#958896]">
            Revise, registre as assinaturas e mantenha o contrato na documentação
            do paciente.
          </p>
        </div>
        {!showForm && (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#684d6c] px-4 text-sm font-semibold text-white"
          >
            <FaFileSignature aria-hidden="true" />
            Novo contrato
          </button>
        )}
      </div>

      <div className="mt-4 rounded-xl border border-[#efdcc9] bg-[#fff8ef] p-4 text-xs leading-5 text-[#8a6348]">
        Modelo inicial sujeito à revisão do profissional e à validação jurídica.
        A assinatura registrada aqui é eletrônica simples; não representa
        certificação ICP-Brasil.
      </div>

      <section className="mt-4 rounded-2xl border border-[#e9ddeb] bg-[#faf7fb] p-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-48 flex-1 text-xs font-medium text-[#766579]">
            Nome do profissional
            <input
              value={profileName}
              onChange={(event) => setProfileName(event.target.value)}
              placeholder="Nome profissional"
              className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] bg-white px-3 text-sm"
            />
          </label>
          <label className="min-w-48 flex-1 text-xs font-medium text-[#766579]">
            CRP
            <input
              value={profileCrp}
              onChange={(event) => setProfileCrp(event.target.value)}
              placeholder="CRP 00/000000"
              className="mt-1.5 h-10 w-full rounded-lg border border-[#eee7ef] bg-white px-3 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={saveProfessionalProfile}
            disabled={isSaving || !profileName.trim() || !profileCrp.trim()}
            className="h-10 rounded-lg border border-[#d8c9db] bg-white px-3 text-xs font-semibold text-[#765b78] disabled:opacity-50"
          >
            Salvar para próximos contratos
          </button>
        </div>
        <p className="mt-2 text-[11px] text-[#99899a]">
          Nome e CRP são gravados uma única vez no perfil profissional e
          reutilizados nos novos contratos.
        </p>
      </section>

      {showForm && (
        <form onSubmit={saveContract} className="mt-5 rounded-2xl border border-[#e9ddeb] bg-[#faf7fb] p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-medium text-[#665866]">
              Título
              <input
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength="200"
                className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Data
              <input
                type="date"
                required
                value={issuedAt}
                onChange={(event) => setIssuedAt(event.target.value)}
                className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Forma de assinatura
              <select
                value={signatureMethod}
                onChange={(event) => setSignatureMethod(event.target.value)}
                className="mt-2 h-11 w-full rounded-xl border border-[#eee7ef] bg-white px-3 text-sm"
              >
                <option value="electronic">Eletrônica simples</option>
                <option value="presential">Presencial</option>
              </select>
            </label>
            <label className="text-sm font-medium text-[#665866] sm:col-span-3">
              Conteúdo
              <textarea
                required
                rows="18"
                maxLength="28000"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[#eee7ef] bg-white px-3.5 py-3 text-sm leading-6"
              />
            </label>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingContractId("");
              }}
              className="h-10 rounded-xl border border-[#eee7ef] px-4 text-sm font-semibold text-[#765b78]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="h-10 rounded-xl bg-[#684d6c] px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {isSaving
                ? "Salvando..."
                : editingContractId
                  ? "Salvar correção"
                  : "Gerar contrato"}
            </button>
          </div>
        </form>
      )}

      {selectedContract &&
        selectedContract.signatureMethod === "electronic" &&
        selectedContract.status !== "signed" && (
        <form onSubmit={signContract} className="mt-5 rounded-2xl border border-[#dfeadd] bg-[#f7faf7] p-5">
          <h3 className="text-sm font-semibold text-[#453748]">
            Registrar assinatura · versão {selectedContract.version}
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-[#665866]">
              Parte
              <select
                value={signatureRole}
                onChange={(event) => {
                  setSignatureRole(event.target.value);
                  setSignatureName(
                    event.target.value === "professional"
                      ? selectedContract.professionalName
                      : event.target.value === "guardian"
                        ? patient.legalGuardian?.name || ""
                        : patient.name,
                  );
                }}
                className="mt-2 h-11 w-full rounded-xl border border-[#dce6da] bg-white px-3 text-sm"
              >
                <option value="professional" disabled={selectedContract.signatures.some((item) => item.role === "professional")}>
                  Profissional
                </option>
                <option value={signerRole} disabled={selectedContract.signatures.some((item) => item.role === signerRole)}>
                  {signerLabel}
                </option>
              </select>
            </label>
            <label className="text-sm font-medium text-[#665866]">
              Nome completo
              <input
                required
                value={signatureName}
                onChange={(event) => setSignatureName(event.target.value)}
                maxLength="160"
                className="mt-2 h-11 w-full rounded-xl border border-[#dce6da] bg-white px-3 text-sm"
              />
            </label>
          </div>
          <label className="mt-4 flex items-start gap-3 text-xs leading-5 text-[#665866]">
            <input
              type="checkbox"
              required
              checked={signatureAcknowledged}
              onChange={(event) => setSignatureAcknowledged(event.target.checked)}
              className="mt-0.5 size-4 accent-[#684d6c]"
            />
            Declaro que li esta versão do contrato, conferi as informações e
            registro minha concordância eletrônica simples.
          </label>
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={isSaving || !signatureAcknowledged || !signatureName}
              className="h-10 rounded-xl bg-[#637f68] px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {isSaving ? "Registrando..." : "Registrar assinatura"}
            </button>
          </div>
        </form>
      )}

      {selectedContract &&
        selectedContract.signatureMethod === "presential" &&
        selectedContract.status === "awaiting_signed_document" && (
          <form
            onSubmit={uploadSignedDocument}
            className="mt-5 rounded-2xl border border-[#e8dfe9] bg-[#faf7fb] p-5"
          >
            <h3 className="text-sm font-semibold text-[#453748]">
              Documento presencial · versão {selectedContract.version}
            </h3>
            <p className="mt-2 text-xs leading-5 text-[#877b89]">
              Primeiro imprima o contrato e colete as assinaturas físicas.
              Depois envie o arquivo assinado; somente após o upload o contrato
              será concluído.
            </p>
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <label className="min-w-56 flex-1 text-sm font-medium text-[#665866]">
                Contrato assinado
                <input
                  type="file"
                  required
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  onChange={(event) =>
                    setSignedFile(event.target.files?.[0] || null)
                  }
                  className="mt-2 block w-full rounded-xl border border-dashed border-[#cdbdd0] bg-white p-3 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[#f0e6f2] file:px-3 file:py-2 file:font-semibold file:text-[#684d6c]"
                />
              </label>
              <button
                type="submit"
                disabled={isSaving || !signedFile}
                className="h-11 rounded-xl bg-[#684d6c] px-4 text-sm font-semibold text-white disabled:opacity-50"
              >
                {isSaving ? "Enviando..." : "Concluir com documento assinado"}
              </button>
            </div>
          </form>
        )}

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-[#fff3f0] px-4 py-3 text-sm text-[#9a574f]">
          {error}
        </p>
      )}

      <div className="mt-6 divide-y divide-[#f3eef3]">
        {isLoading && (
          <p className="py-10 text-center text-sm text-[#958896]">Carregando contratos...</p>
        )}
        {!isLoading && contracts.length === 0 && !showForm && (
          <p className="py-10 text-center text-sm text-[#958896]">
            Nenhum contrato gerado para este paciente.
          </p>
        )}
        {contracts.map((contract) => (
          <article key={contract.id} className="flex flex-wrap items-center gap-3 py-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#4a3c4c]">
                {contract.title} · v{contract.version}
              </p>
              <p className="mt-1 text-xs text-[#958896]">
                {new Date(contract.issuedAt).toLocaleDateString("pt-BR")} ·{" "}
                {contract.status === "signed"
                  ? `${contract.signatureMethod === "presential" ? "Assinado presencialmente" : "Assinado eletronicamente"} e arquivado`
                  : contract.signatureMethod === "presential"
                    ? "Aguardando upload do documento assinado"
                    : `${contract.signatures.length}/2 assinaturas`}
              </p>
            </div>
            {contract.status === "signed" && (
              <span className="flex items-center gap-1.5 rounded-full bg-[#edf5ef] px-2.5 py-1 text-[11px] font-semibold text-[#63816a]">
                <FaCircleCheck aria-hidden="true" />
                Assinado
              </span>
            )}
            {contract.status !== "signed" && (
              <button
                type="button"
                onClick={() => setSelectedContractId(contract.id)}
                className="h-9 rounded-lg bg-[#684d6c] px-3 text-xs font-semibold text-white"
              >
                {contract.signatureMethod === "presential"
                  ? "Enviar contrato assinado"
                  : "Coletar assinaturas"}
              </button>
            )}
            {contract.status === "signed" && contract.signedFileName && (
              <button
                type="button"
                onClick={() => downloadSignedDocument(contract.id)}
                className="flex h-9 items-center gap-2 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78]"
              >
                <FaArrowDown aria-hidden="true" />
                Baixar documento
              </button>
            )}
            {contract.status === "signed" && (
              <button
                type="button"
                onClick={() => correctSignedContract(contract)}
                className="h-9 rounded-lg border border-[#ddd0df] bg-[#f9f5fa] px-3 text-xs font-semibold text-[#684d6c]"
              >
                Criar versão corrigida
              </button>
            )}
            {contract.status !== "signed" && (
              <button
                type="button"
                onClick={() => editContract(contract)}
                className="h-9 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78]"
              >
                Editar
              </button>
            )}
            <button
              type="button"
              onClick={() => printContract(contract)}
              className="flex h-9 items-center gap-2 rounded-lg border border-[#eee7ef] px-3 text-xs font-semibold text-[#765b78]"
            >
              <FaPrint aria-hidden="true" />
              Imprimir
            </button>
            {contract.status !== "signed" && (
              <button
                type="button"
                onClick={() => removeContract(contract.id)}
                aria-label={`Excluir ${contract.title}`}
                className="flex size-9 items-center justify-center rounded-lg text-[#a38da5] hover:bg-[#fff3f0] hover:text-[#9a574f]"
              >
                <FaTrash aria-hidden="true" className="text-xs" />
              </button>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
