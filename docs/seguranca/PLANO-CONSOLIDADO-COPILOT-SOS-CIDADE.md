# Plano Consolidado de Correções Incrementais com GitHub Copilot — SOS Cidade

**Versão do guia:** 3.0 — consolidada e calibrada para entrega acadêmica (CESAR School — ADS)  
**Base da análise:** `SOS_Escola_5P.-copy-main (10).zip` (inspecionado em 08/12/2026)  
**Caminho oficial deste arquivo no repositório:** `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md`  
**Objetivo:** orientar correções pequenas, seguras e revisáveis de segurança (4 pilares), criação de gestores, OTA mobile e coerência documental; preservar contratos e papéis de domínio (`DENUNCIANTE` e `GESTOR`); e atualizar a documentação somente com evidências executadas e verificáveis.

> **Importante:** este documento é um roteiro de trabalho incremental, não um patch automático. O Copilot deve primeiro conferir o estado atual do checkout aberto, executar os testes localmente e nunca alterar ou disparar comandos destrutivos em ambientes externos.

---

# 1. Regras que o Copilot deve seguir em todas as tarefas

Cole este bloco no início de cada conversa do Copilot, ou mantenha-o em `.github/copilot-instructions.md`:

```text
Trabalhe como engenheiro sênior de segurança de aplicações, com foco em correções incrementais.

REGRAS OBRIGATÓRIAS:
1. Antes de editar, leia `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md` e inspecione o código atual. Não presuma que os achados ainda existem.
2. Preserve a arquitetura e as funcionalidades atuais. Faça o menor diff seguro possível.
3. Não reescreva módulos inteiros, não remova telas/rotas/serviços e não troque bibliotecas sem justificativa técnica.
4. Não altere contratos da API sem localizar e atualizar todos os consumidores em `backend/`, `frontend/`, `mobile/`, `e2e/` e `tests/`.
5. Não confie em dados privilegiados enviados pelo cliente: `role`, `userId`, `protocolo`, `situacao`, timestamps (`createdAt`, `updatedAt`), autoria ou permissões.
6. Não coloque segredos, tokens, senhas ou dados pessoais em logs, documentação, exemplos ou testes versionados.
7. Não enfraqueça nem apague testes para obter CI verde.
8. Toda mudança de banco exige migration Prisma versionada, compatibilidade com dados existentes e plano de rollback.
9. Não execute migrations, seeds destrutivos ou comandos de alteração em produção.
10. Para cada tarefa, apresente antes: achado confirmado, arquivos que serão alterados, consumidores afetados, plano de implementação e testes.
11. Depois de implementar, apresente o diff, os comandos executados, resultados reais, limitações e passos manuais.
12. Se não conseguir executar um teste, declare isso. Nunca invente aprovação.
13. Não marque um pilar como integralmente atendido apenas porque o código foi alterado. Exija testes e evidências.
14. Não faça tarefas fora do escopo solicitado. Pare ao concluir a tarefa e aguarde autorização para a próxima.
15. **PRESERVE OS PAPÉIS DE DOMÍNIO:** `DENUNCIANTE` e `GESTOR` são os únicos valores oficiais do sistema. Nunca renomeie, traduza, pluralize, altere maiúsculas/minúsculas, substitua por `USER`, `ADMIN`, `CITIZEN`, `MANAGER` ou crie aliases silenciosos.
16. Antes de alterar qualquer fluxo de usuário/permissão, faça busca global por `DENUNCIANTE`, `GESTOR`, `role`, `authorize`, `createGestor` e `users/gestores` em `backend/`, `frontend/`, `mobile/`, Prisma, seeds, testes e documentação. Apresente o mapa de consumidores.
17. O cadastro público (`POST /users`) deve continuar criando exclusivamente `DENUNCIANTE`. A criação de `GESTOR` deve continuar em fluxo separado (`POST /users/gestores`), autenticado e autorizado no backend. Nunca permita que o cliente escolha `role` para se promover.
18. Não altere enums, strings de situação (`Em Andamento` / `Finalizada`), nomes de campos, contratos ou tipos compartilhados por iniciativa própria. Se uma alteração for indispensável, pare, explique impacto e peça autorização antes de implementá-la.
19. Preserve compatibilidade entre web e Android/iOS. Não trate `X-Client-Platform`, dados locais, `userRole` ou qualquer valor controlável pelo cliente como prova de identidade ou autorização.
20. Para OTA, não confunda atualização JavaScript/assets com atualização nativa. Mudanças em permissões, módulos nativos, plugins, dependências nativas ou configuração que exija novo binário precisam de novo build e distribuição do app.
21. **CONTEXTO ACADÊMICO (SEM PRODUÇÃO REAL):** Este projeto destina-se à entrega da disciplina de Segurança da Informação (CESAR School). Priorize controles verificáveis localmente (`http://localhost`), testes automatizados (Jest/Supertest) e coerência total entre o código e os documentos da entrega (`Atividade Projeto Integrado -SEC.md`, `RESUMO-ARQUITETURA-SEGURANCA.md` e `mobile/docs/seguranca/seguranca-lgpd.md`). Não bloqueie tarefas aguardando infraestrutura cloud paga, lojas de aplicativos ou certificados SSL externos.
```

## Regra especial: papéis, permissões e criação de gestores

Esta regra vale para **todos** os prompts deste documento, inclusive tarefas de segurança, OTA, refatoração, testes e documentação.

Os únicos valores de papel identificados como contrato oficial do projeto são:
- `DENUNCIANTE`
- `GESTOR`

Na cópia analisada (`v10`), o cadastro público em `POST /users` força `role: 'DENUNCIANTE'`, enquanto a criação administrativa usa `POST /users/gestores`, protegida por `authenticate` e `authorize('GESTOR')` em `backend/src/routes/user.routes.ts`. Esses controles devem ser preservados e testados.

**Proibições explícitas para o Copilot:**
- Não substituir `GESTOR` por `ADMIN` nem `DENUNCIANTE` por `USER`.
- Não mudar valores para minúsculas, traduzir strings ou criar novos papéis sem autorização.
- Não remover `authorize('GESTOR')`, não tornar `/users/gestores` público e não aceitar `role` enviado pelo cliente.
- Não usar `role` guardado no AsyncStorage, SecureStore, localStorage, cookie legível por JavaScript ou estado Zustand como autorização no servidor.
- Não alterar o papel padrão do Prisma (`@default("DENUNCIANTE")`) nem seeds sem demonstrar necessidade.
- Não corrigir um erro de criação de gestor escondendo-o, retornando sucesso falso ou ignorando erros do backend.

---

# 2. Auditoria de Documentos Desatualizados / Inconsistentes no Repositório

Antes de executar os prompts, observe os pontos de desalinhamento entre os documentos atuais do projeto (`v10`) e o código-fonte real, para que a tarefa `SEC-09` corrija todos eles de forma sincronizada:

| Arquivo | Estado Atual no Repositório (`v10`) | Divergências Encontradas em Relação ao Código Real |
| :--- | :--- | :--- |
| **`Atividade Projeto Integrado -SEC.md`** *(raiz)* | Documento principal da disciplina (Equipe 8 — ADS, CESAR School). | 1. **Retenção de 180 dias (Seção 8.1 / R10):** afirma que há *"rotina semanal de anonimização de denúncias finalizadas com mais de 180 dias"*, mas `backend/src/jobs/cron.ts` só limpa cache Redis (`0 3 * * *`) e conta denúncias diárias (`0 0 * * *`).<br>2. **Integridade na atualização (Seção 8.1):** afirma que `PATCH /denuncias/:id` já protege a integridade porque só lê `situacao`, mas `denuncia.service.ts` aceita qualquer string arbitrária sem validar máquina de estados (`Em Andamento` -> `Finalizada`) e `createDenuncia` aceita `protocolo`, `situacao`, `createdAt` e `updatedAt` do cliente.<br>3. **Escopo futuro (Seção 10):** lista como pendentes `helmet`, validação de schema de entrada, rate limit/disponibilidade e backup — que serão entregues agora nesta rodada. |
| **`RESUMO-ARQUITETURA-SEGURANCA.md`** *(raiz)* | Resumo executivo da arquitetura de segurança. | 1. **Sessão Web (Seção 2):** descreve apenas o cookie `HttpOnly`, omitindo que `auth.controller.ts` ainda retorna `token` no JSON e `frontend/src/store/useAuthStore.ts` o replica via `js-cookie` com `expires: 7` (enquanto o JWT expira em `24h`).<br>2. **Proteção de abuso (Seção 5):** não documenta ausência de rate limiting nem o limite atual de `20mb` em `backend/src/app.ts`. |
| **`mobile/docs/seguranca/seguranca-lgpd.md`** | Documentação técnica de segurança e LGPD do aplicativo mobile. | 1. **Cache offline:** afirma que o risco de `AsyncStorage` em texto claro está mitigado apenas pela limpeza no logout, sem isolamento por `userId` nem minimização de campos.<br>2. **Política de retenção:** cita retenção sem evidência executável no cron do backend. |
| **`mobile/docs/referencias/registro-auditorias-antigas.md`** | Histórico de auditorias anteriores. | Deve ser preservado apenas como registro histórico (não apagar nem reescrever), referenciando a nova homologação em `SEC-09`. |
| **`README.md`** *(raiz)* e **`backend/README.md`** | Instruções de instalação e execução. | Não documentam as novas variáveis de segurança (`DATA_ENCRYPTION_KEY`, `DATA_RETENTION_DAYS`), as regras de senha forte nem o procedimento local de backup/restauração. |

---

# 3. Preparação do Repositório e Prompt 0

## 3.1 Antes de começar

1. Salve este documento exatamente em `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md`.
2. Crie uma branch de trabalho limpa:

```bash
git status
git switch -c seguranca/4-pilares-entrega-academica
```

## 3.2 Prompt 0 — Diagnóstico do checkout atual (sem editar arquivos)

Cole no Copilot Chat:

```text
Leia integralmente o arquivo `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md`.

Não edite nenhum arquivo ainda.

Inspecione o repositório aberto e confirme se cada achado deste guia ainda existe no código atual. Não copie conclusões antigas sem verificar os arquivos.

Entregue:
1. Estrutura real das pastas `backend/`, `frontend/`, `mobile/`, `e2e/` e `.github/`.
2. Status verificado no código para cada tarefa (`AUTH-GESTOR-01`, `MOB-OTA-01` e `SEC-01` a `SEC-09`): achado confirmado, achado já mitigado ou ponto que exige validação manual.
3. Confirmação das divergências documentais listadas na Seção 2 (`Atividade Projeto Integrado -SEC.md`, `RESUMO-ARQUITETURA-SEGURANCA.md`, `mobile/docs/seguranca/seguranca-lgpd.md`).
4. Arquivos reais envolvidos e seus consumidores.
5. Testes automatizados já existentes em `backend/tests/`, `frontend/tests/`, `mobile/src/**/__tests__/` e `e2e/tests/`.
6. Ordem de execução recomendada, detalhando o acoplamento entre `SEC-01`, `frontend/src/middleware.ts` e `AUTH-GESTOR-01`.

Não altere código, documentação, workflows, banco ou configurações.
Ao final, aguarde minha autorização para iniciar `SEC-01`.
```

---

# 4. Tarefas de Implementação (Prompts Sequenciais)

# SEC-01 — Corrigir exposição do token, sessão web em localhost e CSRF

**Pilares:** Confidencialidade e Autenticidade | **Prioridade:** P0

## Achados confirmados no código (`v10`)
- `backend/src/controllers/auth.controller.ts` cria cookie `authToken` (`httpOnly: true`), mas fixa `secure: true` e `sameSite: 'none'` (o que bloqueia gravação de cookie em `http://localhost:3000`) e devolve `{ user, token }` no JSON.
- `frontend/src/store/useAuthStore.ts` salva o token com `Cookies.set('authToken', ..., { expires: 7 })` (divergindo dos `24h` do JWT) e `frontend/src/lib/api.ts` lê `document.cookie` para enviar `Authorization: Bearer`.
- `frontend/src/middleware.ts` verifica `request.cookies.get('authToken')` e `userRole` para autorizar rotas privadas. Se `authToken` deixar de ser acessível no client sem ajustar `middleware.ts`, as rotas web entram em loop de redirecionamento.
- O app nativo (`mobile/src/services/secureStorage.ts` e `mobile/src/services/http.ts`) depende do token no JSON para armazenar no `expo-secure-store`.

## Prompt SEC-01

```text
Implemente somente a tarefa SEC-01 de `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md`.

Antes de editar:
- Localize todos os usos de `authToken`, `userRole`, `js-cookie`, `document.cookie`, `Authorization`, `credentials` e `middleware.ts` em `backend/`, `frontend/`, `mobile/` e `e2e/`.
- Apresente a lista de arquivos que pretende alterar, como `frontend/src/middleware.ts` funcionará sem ler o JWT em JavaScript, e aguarde minha autorização.

Após autorização, faça uma correção incremental:
1. No backend (`backend/src/controllers/auth.controller.ts`), configure o cookie `authToken` com `httpOnly: true`, `secure: process.env.NODE_ENV === 'production'`, `sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'` e `maxAge: 24 * 60 * 60 * 1000` (compatível com `http://localhost:3000` na demonstração acadêmica).
2. Omita `token` do JSON de resposta de `POST /auth/login` quando o cliente for web (`X-Client-Platform: web`), preservando `{ user, token }` para o aplicativo mobile nativo.
3. No frontend (`frontend/src/lib/api.ts` e `frontend/src/store/useAuthStore.ts`), remova a gravação e leitura de `authToken` via `js-cookie`/`document.cookie`, envie `X-Client-Platform: web` e mantenha `credentials: 'include'`.
4. Atualize `frontend/src/middleware.ts` para usar um cookie não-sensível de sinalização de sessão (`sessionActive`) junto com `userRole` apenas para redirecionamento de UX, mantendo a autorização real exclusivamente no backend via cookie `HttpOnly` e JWT.
5. Implemente proteção CSRF (ex.: padrão Double Submit Cookie ou header customizado validado para requisições mutáveis autenticadas por cookie no web) sem bloquear chamadas Bearer do mobile.
6. Faça `POST /auth/logout` limpar o cookie com os mesmos atributos (`httpOnly`, `secure`, `sameSite`).
7. Atualize os testes unitários do backend e verifique build/lint do frontend.

Pare após concluir SEC-01 e aguarde autorização.
```

---

# AUTH-GESTOR-01 — Corrigir criação, listagem e exclusão de gestores

**Pilares:** Autenticidade e Integridade | **Prioridade:** P0/P1

## Achados já localizados no código (`v10`)
1. **Divergência na mensagem de e-mail duplicado (Web vs. Backend):** `backend/src/controllers/user.controller.ts` retorna `{ success: false, error: 'Este email já está cadastrado.' }` no erro `P2002`, mas `frontend/src/components/criar-gestor-modal.tsx` verifica `errorMsg.toLowerCase().includes("user already exists")`, caindo no erro genérico.
2. **Validação assimétrica de nome (Mobile vs. Backend):** `mobile/src/utils/validation.ts` (`validarGestor`) aceita qualquer nome não vazio, enquanto `backend/src/services/user.service.ts` (`createGestor`) exige `name.length >= 2`.
3. **Exclusão de gestor (`DELETE /users/:id`):** `user.controller.ts` não valida se `id` é inteiro positivo nem trata `P2025` (registro inexistente -> HTTP 404), devolvendo HTTP 500 genérico.
4. **Filtro de listagem (`GET /users?role=...`):** `user.controller.ts` repassa `req.query.role` sem validar se pertence à whitelist `['DENUNCIANTE', 'GESTOR']`.

## Prompt AUTH-GESTOR-01

```text
Implemente somente a tarefa AUTH-GESTOR-01 de `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md`.

Regra inegociável: preserve literalmente os papéis `DENUNCIANTE` e `GESTOR` em todo o projeto. Não renomeie, traduza, altere capitalização nem substitua por ADMIN/USER.

Antes de editar:
- Mostre a tabela de consumidores de `DENUNCIANTE`, `GESTOR`, `createGestor` e `/users/gestores` nos arquivos:
  - `backend/src/routes/user.routes.ts`
  - `backend/src/controllers/user.controller.ts`
  - `backend/src/services/user.service.ts`
  - `frontend/src/components/criar-gestor-modal.tsx`
  - `frontend/src/components/gestores-data-table.tsx`
  - `frontend/src/lib/api.ts`
  - `mobile/src/utils/validation.ts`
  - `mobile/src/hooks/useGestores.ts`
  - `mobile/src/screens/routes/gestor/GestoresScreen.tsx`
- Aguarde autorização.

Após autorização, faça o menor diff seguro:
1. Em `frontend/src/components/criar-gestor-modal.tsx`, trate a mensagem real de duplicidade do backend (`"Este email já está cadastrado."` / HTTP 409 ou 400) e evite duplo clique durante o envio.
2. Em `mobile/src/utils/validation.ts` (`validarGestor`), alinhe a validação de nome para exigir no mínimo 2 caracteres (`trim().length >= 2`), igual ao backend.
3. Em `backend/src/controllers/user.controller.ts`:
   - valide `id` inteiro positivo em `delete` e converta erro Prisma `P2025` em HTTP 404 (`"Usuário não encontrado."`);
   - valide whitelist de `role` (`'DENUNCIANTE'` ou `'GESTOR'`) em `getAll`, rejeitando valores inválidos com HTTP 400;
   - retorne HTTP 409 (ou 400 consistente) quando `P2002` ocorrer em `create` e `createGestor`.
4. Garanta que `POST /users` continue forçando `role: 'DENUNCIANTE'` e `POST /users/gestores` continue protegido por `authenticate` + `authorize('GESTOR')`.
5. Adicione/atualize testes unitários em `backend/tests/unit/user.service.test.ts` (e testes de controller/validação mobile) cobrindo criação válida, duplicidade, tentativa de promoção de papel no cadastro público, exclusão inexistente e filtro de role inválido.

Pare após concluir AUTH-GESTOR-01 e aguarde autorização.
```

---

# SEC-02 — Validar entradas, máquina de estados das denúncias, Helmet e retenção LGPD (180 dias)

**Pilares:** Integridade e Confidencialidade | **Prioridade:** P0

## Achados confirmados no código (`v10`)
- `backend/src/services/denuncia.service.ts` aceita `protocolo`, `situacao`, `createdAt` e `updatedAt` enviados pelo cliente (inclusive `frontend/src/lib/api.ts` e `mobile/src/services/denunciaService.ts` enviam `createdAt` e `updatedAt` no `POST /denuncias`).
- `PATCH /denuncias/:id` grava qualquer string em `situacao` sem validar estados válidos (`Em Andamento` / `Finalizada`) nem impedir reabertura de denúncia `Finalizada`.
- Imagens Base64 não têm validação de formato/magic bytes nem limite por arquivo.
- `backend/src/app.ts` não aplica `helmet()` (prometido na Seção 10 de `Atividade Projeto Integrado -SEC.md`) e `backend/src/jobs/cron.ts` não executa a rotina de anonimização de denúncias finalizadas com mais de 180 dias (prometida na Seção 8.1 / R10 do mesmo documento).

## Prompt SEC-02

```text
Implemente somente a tarefa SEC-02 de `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md`.

Antes de editar:
- Confirme todos os pontos onde `situacao`, `protocolo`, `imagens` e `cron.ts` são usados em `backend/`, `frontend/` e `mobile/`.
- Apresente a lista de arquivos que serão alterados e aguarde autorização.

Após autorização:
1. Em `backend/src/services/denuncia.service.ts` e `denuncia.controller.ts`:
   - ignore/rejeite `protocolo`, `situacao`, `createdAt`, `updatedAt` e `userId` vindos do corpo da requisição; gere `protocolo` e `situacao: 'Em Andamento'` exclusivamente no servidor;
   - valide campos obrigatórios (`tipoDenuncia`, `bairroOcorrencia`, `descricaoOcorrencia`, `dataOcorrencia`) e valide `imagens` (máximo 4 imagens, Data URL JPEG/PNG/WebP válida, verificação de magic bytes e limite máximo de 2 MB por imagem);
   - valide `id` inteiro positivo em `getById`, `update` e `delete`, e limite `_limit` de paginação (máx. 100);
   - implemente máquina de estados explícita em `updateDenuncia`: normalize variações de capitalização (`"Em Andamento"` / `"Em andamento"` -> `"Em Andamento"`, `"Finalizada"` -> `"Finalizada"`), permita apenas `"Em Andamento" -> "Finalizada"` e rejeite transições inválidas ou repetidas com HTTP 409.
2. Remova o envio redundante de `createdAt` e `updatedAt` no payload de criação em `frontend/src/lib/api.ts` e `mobile/src/services/denunciaService.ts`.
3. Instale/configure `helmet` em `backend/src/app.ts` (ou aplique cabeçalhos de segurança equivalentes caso a instalação offline não seja possível, documentando isso) e reduza o limite JSON de `20mb` para `10mb`.
4. Implemente em `backend/src/jobs/cron.ts` a rotina periódica de retenção LGPD (requisito R10 de `Atividade Projeto Integrado -SEC.md`): anonimizar denúncias com `situacao: 'Finalizada'` cujo `updatedAt` seja anterior a `DATA_RETENTION_DAYS` (padrão `180` dias), limpando `userId`, `nomeDenunciante`, `imagens` e definindo `identificacao: false`, preservando o registro estatístico.
5. Adicione testes unitários cobrindo campos forjados na criação, magic bytes inválidos, máquina de estados de `situacao` e execução da função de retenção LGPD.

Pare após concluir SEC-02 e aguarde autorização.
```

---

# SEC-03 — Rate limiting e proteção contra força bruta

**Pilares:** Disponibilidade e Autenticidade | **Prioridade:** P0

## Prompt SEC-03

```text
Implemente somente a tarefa SEC-03 de `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md`.

Antes de editar:
- Inspecione `backend/src/app.ts`, `backend/src/routes/auth.routes.ts`, `backend/src/routes/user.routes.ts`, `backend/src/routes/denuncia.routes.ts` e `backend/src/lib/redis.ts`.
- Apresente os limites propostos por rota e aguarde autorização.

Após autorização:
1. Crie middleware de rate limiting (`backend/src/middlewares/rateLimit.middleware.ts`) que utilize Redis (`redisGet`/`redisSet` de `backend/src/lib/redis.ts`) quando disponível e faça fallback automático para armazenamento em memória (`Map`) se o Redis estiver offline — nunca liberando tentativas ilimitadas.
2. Aplique:
   - limite estrito + bloqueio progressivo no `POST /auth/login` (por IP + e-mail normalizado, retornando HTTP 429 e header `Retry-After`, sem revelar se o e-mail existe);
   - limite no cadastro público `POST /users` e na criação de denúncias `POST /denuncias`;
   - limite global moderado em `backend/src/app.ts` que não atrapalhe o uso normal nem os testes E2E.
3. Configure `app.set('trust proxy', 1)` em `backend/src/app.ts`.
4. Crie testes unitários em `backend/tests/unit/rateLimit.middleware.test.ts` validando janela, bloqueio 429, header `Retry-After`, reset após login bem-sucedido e fallback quando Redis falha.

Pare após concluir SEC-03 e aguarde autorização.
```

---

# SEC-04 — Corrigir falhas silenciosas de descriptografia, cifrar imagens e validar chaves

**Pilares:** Confidencialidade e Integridade | **Prioridade:** P0/P1

## Achado confirmado no código (`v10`)
- Em `backend/src/services/denuncia.service.ts` (`parseImagens`), os blocos `catch` de `decrypt(parsed.nomeDenunciante)` e `decrypt(parsed.descricaoOcorrencia)` devolvem o texto cifrado bruto ao cliente quando a descriptografia falha.
- O campo `imagens` é gravado em JSON em texto claro no banco de dados.

## Prompt SEC-04

```text
Implemente somente a tarefa SEC-04 de `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md`.

Antes de editar:
- Inspecione `backend/src/lib/crypto.ts`, `backend/src/services/denuncia.service.ts`, `backend/src/config/env.ts` e `backend/tests/unit/crypto.test.ts`.
- Apresente a estratégia de retrocompatibilidade para registros legados não cifrados e aguarde autorização.

Após autorização:
1. Em `backend/src/services/denuncia.service.ts`, remova o fallback que devolve `d.descricaoOcorrencia` ou `d.nomeDenunciante` cifrados quando `decrypt()` lança erro. Falhas de autenticação/integridade AES-256-GCM devem registrar apenas erro técnico (ID e campo, sem dados pessoais) e retornar marcador controlado (`"[Conteúdo protegido indisponível]"`).
2. Cifre o array serializado de `imagens` com `encrypt()` antes de gravar no banco e descriptografe em `parseImagens()`, mantendo compatibilidade explícita apenas se o valor armazenado começar com `[` (registros legados).
3. Em `backend/src/config/env.ts`, valide que `JWT_SECRET` e `DATA_ENCRYPTION_KEY` não usem valores fracos/padrão de exemplo quando `NODE_ENV === 'production'`.
4. Adicione testes em `backend/tests/unit/crypto.test.ts` e `denuncia.service.test.ts` comprovando que payload adulterado ou chave errada não vaza ciphertext e que imagens são armazenadas cifradas.

Pare após concluir SEC-04 e aguarde autorização.
```

---

# SEC-05 — Minimizar e isolar o cache offline mobile por usuário

**Pilar:** Confidencialidade | **Prioridade:** P1

## Achado confirmado no código (`v10`)
- `mobile/src/services/cacheService.ts` grava listas de denúncias no `AsyncStorage` sem isolamento por usuário nem minimização de campos.

## Prompt SEC-05

```text
Implemente somente a tarefa SEC-05 de `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md`.

Antes de editar:
- Inspecione `mobile/src/services/cacheService.ts`, `mobile/src/store/useAuthStore.ts`, `mobile/src/store/useDenunciasStore.ts` e `mobile/src/services/__tests__/cacheService.test.ts`.
- Apresente o plano de minimização e isolamento por usuário e aguarde autorização.

Após autorização:
1. Em `mobile/src/services/cacheService.ts`, inclua escopo de usuário/versão na chave de cache (`cache:v2:<scope>:<chave>`), evitando que a troca de conta no mesmo aparelho exiba dados do usuário anterior.
2. Antes de gravar denúncias em cache offline, minimize os dados sensíveis armazenados localmente (remova payloads pesados de `imagens` Base64 do cache offline e garanta que denúncias anônimas nunca persistam `nomeDenunciante` ou `userId`).
3. Garanta que `limparCache()` remova todas as entradas com prefixo `cache:` no logout, na troca de conta e na expiração de sessão (`useAuthStore.ts`).
4. Atualize `mobile/src/services/__tests__/cacheService.test.ts` testando isolamento entre dois usuários, minimização de dados sensíveis e limpeza total no logout.

Pare após concluir SEC-05 e aguarde autorização.
```

---

# SEC-06 — Criar trilha de auditoria administrativa e revogação de sessão no logout

**Pilares:** Integridade e Autenticidade | **Prioridade:** P1

## Prompt SEC-06

```text
Implemente somente a tarefa SEC-06 de `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md`.

Antes de editar:
- Inspecione `backend/prisma/schema.prisma`, `backend/src/services/denuncia.service.ts`, `backend/src/services/user.service.ts`, `backend/src/services/auth.service.ts` e `backend/src/middlewares/auth.middleware.ts`.
- Explique a migration Prisma necessária (`AuditLog`) e aguarde autorização.

Após autorização:
1. Adicione o model `AuditLog` em `backend/prisma/schema.prisma` (`id`, `entity`, `entityId`, `action`, `actorId`, `actorRole`, `previousValue`, `newValue`, `createdAt`) e gere migration local versionada (`npx prisma migrate dev --name add_audit_log`).
2. Registre eventos de auditoria (sem senhas, tokens, imagens ou texto completo da denúncia) nas operações administrativas: alteração de situação de denúncia (`UPDATE_SITUACAO`), exclusão de denúncia (`DELETE_DENUNCIA`), criação de gestor (`CREATE_GESTOR`) e exclusão de usuário (`DELETE_USER`).
3. Crie rota `GET /denuncias/auditoria` (ou `GET /audit-logs`) protegida por `authenticate` + `authorize('GESTOR')` para consulta somente-leitura da trilha.
4. Implemente revogação de JWT no logout (`jti` no payload do token + blacklist no Redis com fallback em memória verificada em `auth.middleware.ts`).
5. Adicione testes unitários validando geração de `AuditLog`, bloqueio de acesso por `DENUNCIANTE` e rejeição de JWT revogado após logout.

Pare após concluir SEC-06 e aguarde autorização.
```

---

# SEC-07 — Remover credenciais fixas de desenvolvimento e proteger seeds

**Pilares:** Confidencialidade e Autenticidade | **Prioridade:** P0

## Prompt SEC-07

```text
Implemente somente a tarefa SEC-07 de `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md`.

Antes de editar:
- Inspecione `docker-compose.yml`, `backend/prisma/seed.ts`, `backend/.env.example`, `render.yaml` e `.github/workflows/mobile-backend-integration.yml`.
- Apresente a lista de alterações mantendo o funcionamento local (`docker compose up`) e do CI, e aguarde autorização.

Após autorização:
1. Em `backend/prisma/seed.ts`, bloqueie explicitamente a execução quando `process.env.NODE_ENV === 'production'` (a menos que `ALLOW_PROD_SEED === 'true'`), impedindo criação de gestores com senha padrão em produção.
2. Em `docker-compose.yml`, substitua segredos fixos hardcoded por interpolação com fallback apenas de desenvolvimento local (ex.: `${JWT_SECRET:?Defina JWT_SECRET no .env}` ou variáveis documentadas no `.env.example`), atualizando `backend/.env.example` e a raiz `.env.example` com instruções de geração (`openssl rand -hex 32`).
3. Preserve as fixtures descartáveis do workflow `.github/workflows/mobile-backend-integration.yml`, documentando que rodam exclusivamente em container isolado de CI.
4. Crie teste unitário comprovando que `seed.ts` recusa execução em `NODE_ENV=production`.

Pare após concluir SEC-07 e aguarde autorização.
```

---

# SEC-08 — Backup, restauração local e hardening do Health Check

**Pilar:** Disponibilidade | **Prioridade:** P1

## Prompt SEC-08

```text
Implemente somente a tarefa SEC-08 de `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md`.

Antes de editar:
- Inspecione `backend/src/app.ts` (rota `/health`), `backend/src/lib/redis.ts` e `docker-compose.yml`.
- Apresente o plano e aguarde autorização.

Após autorização:
1. Revise o endpoint `GET /health` em `backend/src/app.ts` para verificar conectividade real com PostgreSQL (`SELECT 1`) e status degradado do Redis sem expor stack traces, versões internas ou variáveis de ambiente, retornando HTTP 503 apenas se o banco principal estiver indisponível.
2. Crie scripts operacionais seguros em `scripts/backup/`:
   - `backup-db.sh` (executa `pg_dump` com timestamp sem sobrescrever arquivos anteriores);
   - `restore-db.sh` (restaura um arquivo `.sql`/`.dump` em banco alvo especificado, exigindo confirmação explícita e bloqueando execução se `NODE_ENV=production`).
3. Documente o procedimento de backup, restauração e metas de RPO/RTO em `docs/operacao/BACKUP-RESTAURACAO.md`, registrando uma execução de teste local de backup e restauração.

Pare após concluir SEC-08 e aguarde autorização.
```

---

# MOB-OTA-01 — Tornar resiliente o fluxo de atualização OTA mobile

**Pilar:** Disponibilidade e Manutenção Segura | **Prioridade:** P1

## Achado confirmado no código (`v10`)
- `mobile/src/hooks/useAtualizacaoOTA.ts` dispara `Toast.show({ onPress: ... })` após `Updates.fetchUpdateAsync()`. Em overlays de toast, o toque pode falhar ou passar despercebido, e não há guarda contra chamadas concorrentes nem testes unitários dedicados ao hook.

## Prompt MOB-OTA-01

```text
Implemente somente a tarefa MOB-OTA-01 de `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md`.

Antes de editar:
- Inspecione `mobile/src/hooks/useAtualizacaoOTA.ts`, `mobile/app/_layout.tsx`, `mobile/app.json`, `mobile/eas.json` e `mobile/package.json`.
- Apresente o diagnóstico e aguarde autorização.

Após autorização:
1. Em `mobile/src/hooks/useAtualizacaoOTA.ts`:
   - adicione trava contra verificações duplicadas/concorrentes e verificação de componente montado (`isMounted`);
   - ignore verificação quando `__DEV__` for verdadeiro ou `!Updates.isEnabled`;
   - após `Updates.fetchUpdateAsync()` confirmar `isNew`, exiba um `Alert.alert` nativo acessível ("Atualização disponível", com opções "Depois" e "Reiniciar agora" chamando `Updates.reloadAsync()`), em vez de depender apenas de toque em `Toast`;
   - garanta que falhas de rede ou timeout na verificação/download sejam tratadas silenciosamente sem impedir o uso offline/online do app.
2. Crie testes unitários em `mobile/src/hooks/__tests__/useAtualizacaoOTA.test.ts` cobrindo: sem atualização disponível, atualização baixada + confirmação de reload, falha de rede sem crash, e ambiente `__DEV__`.
3. Não execute `eas build` nem `eas update`.

Pare após concluir MOB-OTA-01 e aguarde autorização.
```

---

# SEC-09 — Homologação final e sincronização da documentação acadêmica

**Pilares:** Todos | **Prioridade:** P0/P1 (Executar por último)

## Prompt SEC-09

```text
Implemente somente a tarefa SEC-09 de `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md`.

Faça uma homologação baseada exclusivamente em evidências reais executadas nesta branch. Não invente resultados.

1. Execute as suítes de testes e builds locais:
   - `cd backend && npm run test:unit && npm run build`
   - `cd frontend && npm run lint && npm run build`
   - `cd mobile && npm run test:ci`
2. Atualize de forma coerente e sem contradições:
   - `Atividade Projeto Integrado -SEC.md` (sincronizando os requisitos R01–R10, especialmente R10 de retenção de 180 dias, máquina de estados, rate limiting, auditoria e resultados dos testes executados);
   - `RESUMO-ARQUITETURA-SEGURANCA.md` (atualizando sessão web HttpOnly + CSRF, cifra de imagens, trilha `AuditLog` e revogação `jti`);
   - `mobile/docs/seguranca/seguranca-lgpd.md` (atualizando isolamento de cache por usuário, minimização offline e fluxo OTA);
   - `README.md` e `backend/README.md` (documentando variáveis de ambiente de segurança e scripts de backup/restauração).
3. Preserve intacto o arquivo histórico `mobile/docs/referencias/registro-auditorias-antigas.md`.
4. Para cada um dos quatro pilares (Confidencialidade, Integridade, Disponibilidade e Autenticidade), classifique o status final (`Não atende`, `Parcialmente atende` ou `Integralmente atende`) separando explicitamente:
   - o que foi implementado no código e comprovado por testes automatizados;
   - o que foi validado localmente;
   - o que permanece como limitação de infraestrutura externa (ex.: deploy em nuvem gerenciada / MFA completo) por se tratar de entrega acadêmica.

Não altere código de aplicação nesta tarefa — apenas execute validações e atualize a documentação.
```

---

# 5. Prompt de Revisão Crítica (usar após cada tarefa)

```text
Faça uma revisão crítica da tarefa que acabou de implementar, sem alterar arquivos.

Mostre:
1. Lista de arquivos alterados e resumo fiel do diff.
2. Confirmação de que os papéis `DENUNCIANTE` e `GESTOR` e os fluxos web/mobile existentes foram preservados.
3. Comandos de teste executados e suas saídas reais.
4. Pendências de migration, variáveis de ambiente ou passos manuais de verificação.
5. Riscos residuais.
```

---

# 6. Ordem Recomendada de Execução

1. **Preparação:** Salvar este arquivo em `docs/seguranca/PLANO-CONSOLIDADO-COPILOT-SOS-CIDADE.md` e executar o **Prompt 0**.
2. **`SEC-01` (Sessão Web `HttpOnly` em `localhost` + CSRF + `middleware.ts`)** — desbloqueia o fluxo autenticado web seguro.
3. **`AUTH-GESTOR-01` (Criação, listagem e exclusão de gestores)** — corrige os 4 bugs de contrato/validação encontrados.
4. **`SEC-02` (Validação de denúncias, máquina de estados, `helmet` e cron LGPD 180 dias)**.
5. **`SEC-03` (Rate limiting com Redis + fallback em memória)**.
6. **`SEC-04` (Sem vazamento em falha de `decrypt()`, imagens cifradas e validação de chaves)**.
7. **`SEC-06` (Trilha `AuditLog` no Prisma e revogação de JWT no logout)**.
8. **`SEC-05` e `MOB-OTA-01` (Cache mobile isolado/minimizado e OTA com `Alert` nativo)**.
9. **`SEC-07` e `SEC-08` (Proteção de `seed.ts`, `.env`, `/health` e scripts locais de backup/restore)**.
10. **`SEC-09` (Execução final das suítes e atualização sincronizada de toda a documentação da disciplina)**.