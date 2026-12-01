import LegalDocumentLayout, {
  LegalSection,
} from "../components/LegalDocumentLayout";

export const PRIVACY_VERSION = "2026-12-01";

export default function PrivacyPage() {
  return (
    <LegalDocumentLayout
      title="Política de Privacidade"
      version={PRIVACY_VERSION}
      description="Como o Psymple trata dados pessoais de profissionais, pacientes e demais titulares."
    >
      <LegalSection title="1. Compromisso com a privacidade">
        <p>
          O Psymple considera os dados pessoais e os dados de saúde informações
          sensíveis que exigem acesso restrito, finalidade definida e proteção
          durante todo o ciclo de vida.
        </p>
        <p>
          O profissional é responsável pelas finalidades e decisões relacionadas
          aos dados de seus pacientes. O Psymple opera como serviço de
          processamento para viabilizar os recursos contratados, nos termos do
          contrato e desta Política.
        </p>
      </LegalSection>

      <LegalSection title="2. Dados tratados">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Conta e perfil: nome, e-mail, identificação de autenticação, dados do
            profissional e informações da assinatura;
          </li>
          <li>
            Pacientes: identificação, contato, dados de responsáveis, agenda,
            modalidade e estado do cadastro;
          </li>
          <li>
            Atendimento: prontuários, sessões, anamnese, objetivos, documentos,
            laudos, atestados, anexos e observações clínicas;
          </li>
          <li>
            Comunicação: telefone, consentimentos, confirmações, solicitações
            de reagendamento e registros de envio assistido;
          </li>
          <li>
            Finanças: valores, pacotes, pagamentos, pendências e informações
            profissionais usadas em recibos;
          </li>
          <li>
            Segurança: registros técnicos, endereço IP quando estritamente
            necessário, sessão, logs e evidências de acesso.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Finalidades e bases legais">
        <p>
          Os dados são tratados para autenticação, execução do serviço,
          manutenção da agenda, segurança, cobrança, suporte, cumprimento de
          obrigações legais e exercício regular de direitos.
        </p>
        <p>
          Dados de pacientes devem ser usados pelo profissional apenas quando
          houver finalidade legítima e base legal válida. O uso de consentimento
          não será presumido para todo tratamento; a análise depende da
          finalidade, das obrigações profissionais e da legislação aplicável.
        </p>
      </LegalSection>

      <LegalSection title="4. Aceites e evidências">
        <p>
          Ao aderir, são registradas a identidade da conta, as versões aceitas
          dos Termos e desta Política, a data e a hora, o contexto do aceite e,
          quando opcional, a escolha de comunicações de marketing.
        </p>
        <p>
          O registro de marketing é independente da contratação. Negar essas
          comunicações não impede o uso do serviço.
        </p>
      </LegalSection>

      <LegalSection title="5. Compartilhamento e fornecedores">
        <p>
          Os dados podem ser processados por fornecedores necessários à
          operação, como autenticação, hospedagem, banco de dados, infraestrutura
          de e-mail ou pagamentos. O compartilhamento deve ser limitado ao
          necessário e regulado por contratos de proteção de dados.
        </p>
        <p>
          A lista atualizada de fornecedores relevantes, seus países e mecanismos
          de transferência internacional deverá ser disponibilizada no canal
          oficial de privacidade antes do lançamento.
        </p>
      </LegalSection>

      <LegalSection title="6. Segurança">
        <p>
          São adotados controles de autenticação, segregação das contas,
          restrição de acesso, transmissão protegida e validação de anexos. A
          segurança é continuamente revisada, mas nenhuma tecnologia elimina
          integralmente riscos.
        </p>
        <p>
          O profissional deve usar dispositivo confiável, credenciais
          individuais e práticas adequadas de sigilo. Dados enviados pelo
          WhatsApp ou outros canais externos também ficam sujeitos aos riscos e
          políticas desses serviços.
        </p>
      </LegalSection>

      <LegalSection title="7. Retenção e eliminação">
        <p>
          Os dados são conservados durante a relação contratual e pelos prazos
          necessários ao cumprimento legal, defesa de direitos e obrigações
          profissionais. A guarda de prontuários e documentos psicológicos deve
          seguir a regulamentação aplicável ao profissional.
        </p>
        <p>
          Após o cancelamento, o profissional autenticado continua podendo
          solicitar a exportação dos dados da própria conta no painel de
          assinatura. O arquivo estruturado inclui as informações disponíveis
          na plataforma, inclusive anexos e documentos clínicos. A solicitação,
          a data e a quantidade de registros por categoria são registradas para
          segurança e auditoria.
        </p>
        <p>
          O acesso operacional aos dados é encerrado conforme o contrato, mas
          determinados dados podem permanecer bloqueados pelo período necessário
          às obrigações legais, profissionais, de segurança e exercício regular
          de direitos. Dados de backup podem permanecer até a expiração segura
          dos ciclos de backup.
        </p>
      </LegalSection>

      <LegalSection title="8. Direitos dos titulares">
        <p>
          O titular pode solicitar confirmação de tratamento, acesso, correção,
          anonimização, portabilidade, revogação de consentimento quando
          aplicável, informação sobre compartilhamentos e eliminação, observadas
          as hipóteses legais.
        </p>
        <p>
          Solicitações relativas aos dados clínicos devem ser atendidas pelo
          profissional responsável, com apoio do Psymple quando necessário. A
          identidade do solicitante será validada antes da entrega ou alteração.
        </p>
      </LegalSection>

      <LegalSection title="9. Incidentes e contato">
        <p>
          Suspeitas de acesso indevido, perda de dados ou outra violação devem
          ser comunicadas imediatamente pelo canal de privacidade. O incidente
          será registrado, contido, analisado e comunicado às partes ou
          autoridades quando necessário.
        </p>
        <p>
          O nome do encarregado e os canais de privacidade, suporte e
          atendimento aos titulares deverão constar da versão publicada antes
          do início da operação comercial.
        </p>
      </LegalSection>

      <LegalSection title="10. Alterações desta Política">
        <p>
          Esta Política pode ser atualizada por mudanças legais, técnicas ou do
          serviço. A versão vigente será disponibilizada com sua data de
          atualização. Se a mudança exigir nova manifestação, ela será solicitada
          antes da continuidade do uso.
        </p>
      </LegalSection>
    </LegalDocumentLayout>
  );
}
