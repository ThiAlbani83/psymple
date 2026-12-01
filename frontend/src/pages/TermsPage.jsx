import LegalDocumentLayout, {
  LegalSection,
} from "../components/LegalDocumentLayout";

export const TERMS_VERSION = "2026-12-01";

export default function TermsPage() {
  return (
    <LegalDocumentLayout
      title="Termos de Uso"
      version={TERMS_VERSION}
      description="Regras para o uso do Psymple, plataforma de apoio à gestão de consultórios e registros clínicos."
    >
      <LegalSection title="1. Sobre estes Termos">
        <p>
          Estes Termos regulam o acesso e o uso do Psymple pelo profissional
          habilitado que contrata ou avalia a plataforma. O aceite confirma que
          o usuário leu, compreendeu e concorda com estas condições.
        </p>
        <p>
          Os dados cadastrais completos da empresa responsável, inclusive razão
          social, CNPJ, endereço e canal de atendimento, deverão constar da
          versão publicada antes do início da operação comercial.
        </p>
      </LegalSection>

      <LegalSection title="2. Finalidade do serviço">
        <p>
          O Psymple oferece recursos de cadastro de pacientes, agenda, prontuário,
          anamnese, financeiro, anexos, emissão de documentos e relatórios.
        </p>
        <p>
          A plataforma é uma ferramenta de apoio. Ela não presta atendimento
          psicológico, não realiza diagnóstico, não emite decisão clínica e não
          substitui a responsabilidade técnica, ética e profissional do usuário.
        </p>
      </LegalSection>

      <LegalSection title="3. Cadastro e elegibilidade">
        <p>
          O usuário declara possuir capacidade jurídica e, quando aplicável,
          habilitação profissional e inscrição válida no conselho competente.
          A responsabilidade pela veracidade das informações de cadastro é do
          usuário.
        </p>
        <p>
          A conta é pessoal e as credenciais não devem ser compartilhadas. O
          profissional deve manter dispositivos, senhas e sessões protegidos e
          comunicar suspeitas de acesso indevido.
        </p>
      </LegalSection>

      <LegalSection title="4. Dados de pacientes e prontuários">
        <p>
          O profissional decide quais informações clínicas registra e é
          responsável pela legitimidade, qualidade, finalidade e necessidade dos
          dados de seus pacientes.
        </p>
        <p>
          O usuário deve cumprir a legislação aplicável, o Código de Ética
          Profissional do Psicólogo e as orientações do Conselho Federal ou
          Regional de Psicologia, inclusive quanto a prontuários, documentos,
          sigilo, guarda e descarte.
        </p>
        <p>
          Resumos, modelos e assistentes da plataforma servem como rascunhos e
          exigem revisão. O profissional permanece responsável por qualquer
          informação salva, assinada, compartilhada ou emitida.
        </p>
      </LegalSection>

      <LegalSection title="5. Período gratuito e assinatura">
        <p>
          Novas contas podem conhecer a plataforma durante o período gratuito
          indicado na adesão. O prazo de sete dias começa somente depois do
          aceite da versão vigente destes Termos e da Política de Privacidade.
        </p>
        <p>
          A contratação paga será sempre precedida pela apresentação do plano,
          valor total, periodicidade, condições de renovação, cancelamento e
          reembolso. Nenhum plano será cobrado apenas pelo início do período
          gratuito.
        </p>
      </LegalSection>

      <LegalSection title="6. Uso proibido">
        <ul className="list-disc space-y-2 pl-5">
          <li>Violar a lei, direitos de terceiros ou o sigilo profissional;</li>
          <li>Acessar ou tentar acessar dados de outra pessoa ou conta;</li>
          <li>Enviar arquivos maliciosos, conteúdo ilícito ou dados desnecessários;</li>
          <li>Usar a plataforma para decisões clínicas automáticas;</li>
          <li>Fazer engenharia reversa, sobrecarregar ou comprometer o serviço;</li>
          <li>Compartilhar credenciais ou utilizar a conta para terceiros.</li>
        </ul>
      </LegalSection>

      <LegalSection title="7. Suspensão e encerramento">
        <p>
          A conta poderá ser suspensa em caso de risco de segurança, fraude,
          inadimplência, violação destes Termos ou determinação legal. Sempre
          que possível e adequado, o usuário será informado e poderá contestar a
          medida.
        </p>
        <p>
          Ao encerrar a assinatura, o profissional autenticado poderá gerar a
          exportação de sua conta pelo painel de assinatura, mesmo sem acesso
          aos demais recursos operacionais. A exportação será entregue em
          arquivo estruturado e poderá conter dados pessoais, dados de saúde e
          anexos; seu armazenamento e uso posterior são responsabilidade do
          profissional.
        </p>
        <p>
          A geração da exportação será registrada na conta sem duplicar o
          conteúdo exportado. Depois do prazo de acesso aplicável, os dados
          permanecerão com acesso bloqueado apenas pelo período necessário às
          obrigações legais, profissionais, de segurança e exercício de direitos,
          conforme a Política de Privacidade.
        </p>
      </LegalSection>

      <LegalSection title="8. Disponibilidade, alterações e responsabilidade">
        <p>
          O serviço pode passar por manutenção, atualizações ou indisponibilidade
          de terceiros. O usuário deve manter backups ou exportações que sejam
          necessários para sua atividade profissional.
        </p>
        <p>
          Mudanças relevantes nestes Termos serão informadas de forma adequada.
          Uma nova aceitação será solicitada quando juridicamente necessária.
        </p>
      </LegalSection>

      <LegalSection title="9. Contato e legislação">
        <p>
          O canal oficial de suporte, privacidade e exercício de direitos deverá
          ser publicado antes da disponibilização comercial. Dúvidas sobre
          segurança, cobranças ou uso também poderão ser encaminhadas por esse
          canal.
        </p>
        <p>
          Estes Termos devem ser interpretados de acordo com a legislação
          brasileira, respeitados os direitos do consumidor quando aplicáveis.
        </p>
      </LegalSection>
    </LegalDocumentLayout>
  );
}
