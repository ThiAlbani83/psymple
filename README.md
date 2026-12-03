# Psymple

Aplicação de gestão para consultórios psicológicos organizada em um monorepo:

- `frontend/`: React, Vite e Clerk.
- `backend/`: API Node.js, Express, Clerk e MongoDB/Mongoose.

## Desenvolvimento

Instale todas as dependências na raiz:

```sh
npm install
```

Prepare os ambientes:

- Copie `frontend/.env.example` para `frontend/.env`.
- Copie `backend/.env.example` para `backend/.env`.
- Preencha as variáveis indicadas em cada arquivo.

Execute frontend e backend em terminais separados:

```sh
npm run dev:frontend
npm run dev:backend
```

## Trial e assinatura

No primeiro acesso autenticado, o backend cria uma conta aguardando a adesão
legal. O período de sete dias somente começa após o usuário registrar
separadamente o aceite dos **Termos de Uso** e da **Política de Privacidade**.
O registro conserva as versões aceitas, data e hora, origem da adesão e a
escolha opcional sobre comunicações de marketing.

A data inicial do trial é imutável, portanto novos acessos ou recargas não
reiniciam o período. Contas antigas mantêm a data original quando realizarem o
novo aceite legal.

Para conceder avaliação sem prazo a contas específicas, configure
`UNLIMITED_TRIAL_USER_IDS` no backend com os IDs de usuário do Clerk separados
por vírgula. Esses usuários continuam sujeitos ao aceite legal, mas não ficam
sem acesso ao fim do período normal de sete dias.

Os documentos públicos ficam disponíveis em `/termos-de-uso` e
`/politica-de-privacidade`. Os textos são modelos operacionais iniciais e devem
ser revisados pela assessoria jurídica antes da operação comercial, incluindo
a identificação da empresa, fornecedores, contatos e encarregado.

`GET /api/account` permanece acessível durante o bloqueio para informar o estado
do plano. As APIs de pacientes, agenda, prontuário e sessões retornam `402`
quando o trial termina e não existe assinatura ativa.

O botão de checkout em `/assinatura` ainda precisa ser conectado ao provedor de
pagamento escolhido. O webhook desse provedor deverá atualizar
`subscriptionStatus` e `subscriptionEndsAt` no modelo `Account`.

O perfil do paciente possui um fluxo de contrato terapêutico versionado.
Contratos eletrônicos simples registram as manifestações do profissional e do
paciente ou responsável. Contratos presenciais só são concluídos após o upload
do PDF ou imagem efetivamente assinados. O conteúdo fica na aba **Contrato**,
sem duplicação em Anexos ou Documentos. Esse recurso não representa assinatura
ICP-Brasil e deve ser revisado juridicamente.

Não utilize credenciais secretas do Clerk ou a connection string do MongoDB no frontend. O backend deve validar a sessão do Clerk e filtrar todos os dados pelo usuário autenticado.

## Recursos da API

Os endpoints abaixo exigem o token da sessão do Clerk no cabeçalho
`Authorization: Bearer <token>`:

- `GET /api/patients/:patientId/medical-record`
- `PUT /api/patients/:patientId/medical-record`
- `GET /api/patients/:patientId/sessions`
- `POST /api/patients/:patientId/sessions`
- `PATCH /api/patients/:patientId/sessions/:sessionId`
- `GET /api/appointments?from=YYYY-MM-DD&to=YYYY-MM-DD`
- `POST /api/appointments`
- `DELETE /api/appointments/:appointmentId`
- `PATCH /api/appointments/:appointmentId/status` com `Agendado`, `Realizado`, `Falta` ou `Cancelado`
- `PATCH /api/patients/:patientId` para editar dados cadastrais e status

Prontuários e sessões ficam vinculados ao profissional e ao paciente. O
frontend nunca recebe registros pertencentes a outro usuário autenticado.

Ao marcar um agendamento como `Realizado`, o backend cria ou localiza a sessão
correspondente e retorna seu `sessionId`. A sessão recebe a data, o horário, a
modalidade e a observação do agendamento. Repetir a operação reabre o mesmo
registro, sem criar duplicatas.

## Lembretes e confirmações

Os lembretes são opcionais por paciente e agendamento e usam envio assistido
pelo WhatsApp. O servidor procura agendamentos a 24 horas e 2 horas do horário
marcado, prepara a mensagem e registra um alerta quando uma consulta ainda não
foi confirmada 12 horas antes.

O profissional clica em **Abrir WhatsApp**, revisa a mensagem preenchida e
confirma o envio no próprio aplicativo. O sistema não afirma que a mensagem foi
entregue ou lida. Esse fluxo não exige API da Meta, número conectado, template
aprovado, webhook ou token externo.

A confirmação e a solicitação de reagendamento usam um token público
exclusivo por agendamento. Ele não exige login do paciente e não concede acesso
a prontuários.

## WhatsApp assistido

O link usa `wa.me` para abrir o aplicativo/web do WhatsApp do profissional com
o telefone do paciente ou responsável e a mensagem já codificada. O profissional
permanece responsável por revisar e enviar. A funcionalidade registra os estados
`prepared` e `opened`; não registra entrega automática.

## Agenda recorrente inteligente

No calendário, **Agenda inteligente** permite:

- Criar séries semanais, quinzenais ou mensais em lote;
- Validar toda a série antes da criação e exibir conflitos;
- Bloquear horários;
- Pausar e reativar sessões futuras de uma série;
- Adicionar pacientes à lista de espera;
- Sugestões de vagas a partir dos dias e período preferidos;
- Preencher uma vaga diretamente a partir da lista de espera.

Horários bloqueados, sessões agendadas e recorrências usam o mesmo mecanismo de
conflito. Cancelar ou realizar uma sessão libera sua posição para novas
ocupações, enquanto o histórico continua registrado.

## Modelos clínicos e notas rápidas

A página **Modelos clínicos** disponibiliza estruturas iniciais para TCC,
Psicanálise, Humanista, acompanhamento infantil, primeira consulta e avaliação
de alta. Os modelos padrão podem ser duplicados e personalizados; modelos
personalizados podem ser criados, editados e excluídos.

Durante a criação ou edição de uma sessão, o profissional seleciona um modelo
e o aplica aos campos vazios. O conteúdo já escrito é preservado, evitando
sobrescrita acidental.

A aba **Prontuário** do paciente reúne o histórico e a edição dos registros de
sessão. A agenda também permite iniciar um atendimento, registrar a sessão em
tempo real e acompanhar um cronômetro de 50 minutos.

O perfil do paciente também conta com **Anexos** para documentos de até 2 MB e
**Documentos** para emissão e impressão de laudos psicológicos, atestados,
declarações e encaminhamentos.

## Plano terapêutico mensurável

A jornada clínica acompanha objetivos terapêuticos com linha de base, indicador,
unidade, meta, situação e periodicidade de revisão. Cada objetivo mantém
avaliações datadas de 0 a 10, exibidas em mini-histórico e na linha do tempo.
Registros antigos continuam válidos e recebem os novos campos apenas quando
forem editados.

## Resumo pré-sessão assistido

A jornada clínica possui um assistente local que sintetiza a última sessão,
tarefas combinadas, temas recorrentes, pendências e observações importantes.
O processamento usa apenas os registros do profissional e não envia dados
clínicos para provedores externos.

O prontuário também pode gerar um rascunho de evolução a partir da última
sessão. O texto aparece no campo editável e só é persistido quando o profissional
revisa e clica em **Salvar prontuário**. A síntese não emite diagnóstico,
prognóstico ou decisão clínica automática.

## Deploy do backend no Render

O repositório inclui [render.yaml](./render.yaml) para criar o serviço web.

1. Envie o repositório para um provedor Git aceito pelo Render.
2. No Render, selecione **New > Blueprint** e conecte o repositório.
3. Revise o serviço `psych-api`.
4. Configure as variáveis solicitadas:
   - `FRONTEND_URL=https://seu-app.vercel.app`
   - `CORS_ALLOWED_ORIGINS=https://seu-app.vercel.app,https://seu-dominio.com`
   - `MONGODB_URI=...`
   - `CLERK_PUBLISHABLE_KEY=pk_...`
   - `CLERK_SECRET_KEY=sk_...`
5. Aguarde o health check em `/api/health`.

O `PORT` é fornecido pelo Render e não deve ser fixado no painel. O frontend
deve usar a URL pública da API, por exemplo
`VITE_API_URL=https://psych-api.onrender.com`.

No MongoDB Atlas, libere a origem de rede usada pelo Render em **Network
Access**. O serviço gratuito do Render usa infraestrutura com endereços de saída
que podem variar; nesse caso, não existe garantia de um IP individual
permanente. Prefira credenciais dedicadas, uma senha forte, privilégios mínimos
e rotação de segredo. Se não houver IP de saída estático disponível, avalie
usar `0.0.0.0/0` somente como configuração temporária no Atlas, consciente do
risco, ou um serviço de saída/provedor com IP estático.

O serviço gratuito pode entrar em suspensão após inatividade. Enquanto a API
estiver suspensa, os lembretes assistidos não são preparados em segundo plano;
ao retornar, o processador volta a conferir os horários pendentes.
## Anamnese

A página **Modelos de anamnese** disponibiliza roteiros para avaliação adulta,
primeira consulta, acompanhamento infantil e contexto familiar. Os modelos
padrão podem ser personalizados em cópias; modelos próprios podem ser criados,
editados e excluídos.

No perfil do paciente, a aba **Anamnese** permite selecionar um modelo, preencher
suas seções e manter registros históricos editáveis. Cada registro preserva o
nome e a estrutura do modelo usado.

## Gestão financeira

O módulo **Financeiro** controla valor por sessão, cobrança de cancelamentos,
pacotes, pagamentos pendentes e mensalidades. Os agendamentos podem ser avulsos
ou vinculados a pacotes ativos; sessões realizadas e faltas consomem sessões do
pacote.

Pagamentos podem ser marcados como pendentes, pagos ou isentos. Pagamentos
recebidos geram número de recibo e podem ser impressos. O dashboard mostra
recebido no mês, saldo pendente e previsão de receita considerando sessões
agendadas.

Em **Financeiro**, o profissional pode salvar sua chave Pix e o nome do titular.
Essa configuração é incluída nos lembretes assistidos de sessões avulsas com
valor ou sessões vinculadas a pacote, sem exposição em rotas públicas.
