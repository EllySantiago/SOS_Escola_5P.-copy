# Plano de Auditoria, Atualização e Expansão de Testes — SOS Cidade (Backend, Web, Mobile e CI/CD)

Este documento foi estruturado para ser usado em um chat dedicado de **QA / Testes Automatizados** no GitHub Copilot após as alterações de UX/UI, Perfil LGPD, Prioridade, Imagens e Bairros. Ele cobre a auditoria de cobertura (incluindo o app Mobile), a atualização dos testes quebrados pelo redesign, a criação de novos testes unitários/integração/E2E e a execução automatizada contra a **URL de Deploy (Vercel + Render)** nos workflows do GitHub Actions.

---

## Escopo dos Testes a Cobrir

1. **Auditoria de Cobertura Mobile & Web (`Prompt 0`):** Mapear o que já existe em `backend/`, `frontend/` e `mobile/` (Jest, React Testing Library, Vitest, Playwright/Cypress, Maestro/RNTL), identificando lacunas críticas no mobile e testes desatualizados após a separação de `/login` e `/cadastro`.
2. **Atualização e Novos Testes de Autenticação e UX (`Prompt 1`):**
   - Fluxos separados em `/login` e `/cadastro` (renderização, navegação entre telas, validação da ordem dos campos com aceite de termos após a senha, bloqueio sem aceitar os termos).
   - Proxy same-origin (`/api/backend/[...path]`) e middleware de proteção de rotas públicas (`/`, `/login`, `/cadastro`) vs privadas (`/dashboard`, `/homepage-denunciante`, `/gestores`).
3. **Testes de Perfil Próprio (LGPD), Criação de Gestor, Imagens e Prioridade (`Prompt 2`):**
   - Autoatendimento LGPD: visualização de perfil e exclusão da própria conta (`DELETE /users/me`) para `DENUNCIANTE` e `GESTOR`, incluindo a trava de segurança que impede excluir o último gestor ativo.
   - Criação de novo `GESTOR` pelo painel administrativo e atualização da listagem.
   - Denúncias: abertura de imagens anexadas no modal Lightbox, marcação/filtro de prioridade (`PRIORITARIA` / `OCORRÊNCIAS PRIORITÁRIAS`) e consistência da lista unificada de bairros do Recife entre Backend, Frontend e Mobile.
4. **Cobertura Completa de Testes no Mobile (`Prompt 3`):**
   - Criar/expandir suíte de testes unitários e de componentes no `mobile/` (`jest-expo` + `@testing-library/react-native`) cobrindo Login/Cadastro, Formulário de Nova Denúncia, `BairroSelector` (sincronizado com Web/Backend), `DetalheDenunciaScreen` (visualização de imagem), `StatusPicker` (prioridade) e `MapaScreen` (renderização e fallback seguro sem crash).
5. **Workflows do GitHub Actions contra o Link de Deploy (`Prompt 4`):**
   - Adicionar opção nos workflows (`.github/workflows/`) com `workflow_dispatch` (input `deploy_url`, padrão `https://sos-escola-5-p-copy.vercel.app`) + execução automática pós-deploy para rodar testes E2E / Smoke Tests contra o ambiente publicado na Vercel e Render.

---

## Prompt 0 — Checagem de Cobertura de Testes (Web, Backend e Mobile)

> **Instrução:** Rode este prompt primeiro no chat de Testes do Copilot para levantar o inventário real de testes e apontar o que quebrou ou está descoberto no Mobile.

```
Atue como Engenheiro de QA / SDET Sênior. Faça uma auditoria completa da estrutura de testes de todo o monorepo (`backend`, `frontend` e `mobile`) e dos workflows em `.github/workflows/`, sem modificar arquivos ainda. Entregue um diagnóstico técnico cobrindo:

1. **Inventário Atual de Testes:**
   - Liste todos os frameworks, scripts (`package.json`) e arquivos de teste existentes em `backend/`, `frontend/` e `mobile/`.
   - Informe quais testes estão falhando ou desatualizados devido às mudanças recentes:
     - Separação das rotas `/login` e `/cadastro` e reposicionamento do checkbox de Termos para após o campo `Senha`.
     - Proxy `/api/backend/[...path]` no Next.js.
     - Novas funcionalidades: Perfil Próprio / Exclusão LGPD (`DELETE /users/me`), Criação de Gestor, Lightbox de imagens, Status/Prioridade de denúncias e lista unificada de bairros.

2. **Análise de Cobertura do Mobile (`mobile/`):**
   - Verifique se `mobile/package.json` possui `jest`, `jest-expo` e `@testing-library/react-native` configurados e rodando.
   - Liste quais telas e componentes críticos do Mobile estão **sem testes** (ex.: `LoginScreen`, `CadastroScreen`, `NovaDenunciaScreen`, `BairroSelector`, `DetalheDenunciaScreen`, `MapaScreen`, `StatusPicker`, serviços de API e armazenamento de token).

3. **Análise dos Workflows (`.github/workflows/`):**
   - Liste os arquivos YAML existentes em `.github/workflows/`, o que cada um executa atualmente e como parametrizar a URL do deploy (Vercel/Render) para rodar testes E2E/Smoke automatizados sob demanda (`workflow_dispatch`) e em pull requests/pushes.
```

---

## Prompt 1 — Atualizar Testes Quebrados e Cobrir Login, Cadastro e Proxy

> **Objetivo:** Adaptar os testes antigos ao novo layout de `/login` e `/cadastro` e cobrir o roteamento/proxy do Next.js.

```
Atualize a suíte de testes do `frontend` (e `backend`, se aplicável) para refletir o redesign de autenticação e o proxy same-origin:

1. **Testes das Telas `/login` e `/cadastro` (`frontend/`):**
   - Atualize os testes existentes que buscavam Login e Cadastro na mesma página para testarem separadamente:
     - Página `/login`: renderiza campos `Email` e `Senha`, o checkbox de Termos aparece **depois** do campo `Senha`, bloqueia o envio se os termos não estiverem marcados e possui link funcional para `/cadastro`.
     - Página `/cadastro`: renderiza `Nome Completo`, `Email`, `Senha` e checkbox de Termos (nessa ordem), valida campos obrigatórios e possui link funcional para `/login`.
   - Adicione testes de integração verificando o fluxo completo de submissão (sucesso com redirecionamento por perfil `DENUNCIANTE` -> `/homepage-denunciante` e `GESTOR` -> `/dashboard`, e tratamento de erro `401`/`400`).

2. **Testes do Middleware e Proxy (`/api/backend/[...path]`):**
   - Crie testes unitários para `frontend/src/middleware.ts` garantindo que `/`, `/login` e `/cadastro` sejam acessíveis sem sessão, enquanto `/dashboard`, `/gestores` e `/minhas-denuncias` redirecionam usuários não autenticados para `/login`.
   - Crie testes unitários para o route handler `frontend/src/app/api/backend/[...path]/route.ts` garantindo o repasse correto de método HTTP, headers (`authorization`, `cookie`, `content-type`), body e headers `set-cookie` vindos do backend.
```

---

## Prompt 2 — Testes de Perfil Próprio (LGPD), Criação de Gestor, Imagens, Prioridade e Bairros

> **Objetivo:** Garantir cobertura automatizada para todas as novas regras de negócio e correções funcionais no Backend e Frontend.

```
Crie testes automatizados no `backend` e no `frontend` cobrindo as novas funcionalidades e correções:

1. **Perfil Próprio e Exclusão de Dados LGPD (`DELETE /users/me`):**
   - **Backend:** Teste de integração cobrindo:
     - Denunciante exclui a própria conta com sucesso (`200`/`204`), dados pessoais são removidos/anonimizados e evento é gravado no log de auditoria.
     - Gestor exclui a própria conta quando existe outro gestor ativo.
     - Sistema bloqueia (`400`) a exclusão quando o usuário é o **único gestor ativo** restante.
     - Requisição sem autenticação retorna `401`.
   - **Frontend:** Teste do menu do usuário (`user-nav.tsx`) e da tela/modal **"Meu Perfil e Dados (LGPD)"**, validando a abertura do modal de confirmação de exclusão e o disparo da chamada `DELETE /users/me` com logout automático.

2. **Criação de Novo Gestor:**
   - **Backend e Frontend:** Teste verificando que um gestor autenticado consegue abrir o modal de criação, preencher os dados do novo gestor, enviar `POST` com sucesso e visualizar o novo gestor na tabela `/gestores`, enquanto um `DENUNCIANTE` recebe `403 Forbidden`.

3. **Imagens (Lightbox) e Prioridade nas Denúncias:**
   - **Backend:** Teste validando a atualização de status/prioridade da denúncia (`PRIORITARIA`, `PENDENTE`, `EM_ANALISE`, `CONCLUIDA`) e a listagem de ocorrências prioritárias.
   - **Frontend:**
     - Teste de componente garantindo que ao clicar na miniatura da imagem de uma denúncia, o **Modal Lightbox** abre exibindo a imagem em tamanho ampliado e fecha ao clicar em fechar ou pressionar `Escape`.
     - Teste garantindo que o gestor consegue marcar uma denúncia como **Prioritária** e ela passa a aparecer destacada na seção de ocorrências prioritárias.

4. **Consistência de Bairros (Contrato Cross-Platform):**
   - Crie um teste automatizado que importa a lista oficial de bairros de `backend/src/constants/bairros.ts`, `frontend/src/constants/bairros.ts` e `mobile/src/constants/bairros.ts` e verifica que os três arrays possuem exatamente os mesmos itens, na mesma grafia e ordem alfabética.
```

---

## Prompt 3 — Cobertura Completa de Testes no Aplicativo Mobile (`mobile/`)

> **Objetivo:** Estruturar e expandir os testes automatizados do app Expo/React Native para evitar regressões antes de gerar o APK.

```
Configure e expanda a suíte de testes automatizados no diretório `mobile/` usando `jest-expo` e `@testing-library/react-native`:

1. **Configuração Base (`mobile/package.json` e `jest.setup.js`):**
   - Garanta que `npm test` no diretório `mobile/` execute sem erros de transpilaçao do Expo/React Native, configurando mocks seguros para `expo-secure-store`, `expo-location`, `expo-image-picker`, `react-native-maps` e `@react-navigation/native`.

2. **Testes de Telas e Componentes Críticos do Mobile:**
   - **Autenticação (`LoginScreen` / `CadastroScreen`):** Valide preenchimento de campos, aceite obrigatório dos termos após a senha e chamadas ao serviço de autenticação.
   - **Criação de Denúncia e Bairros (`NovaDenunciaScreen` / `BairroSelector`):** Valide seleção de categoria, seleção de bairro da lista oficial do Recife, anexo de foto e validação de campos obrigatórios.
   - **Detalhes da Denúncia e Imagens (`DetalheDenunciaScreen`):** Valide exibição do protocolo, situação/prioridade e abertura da imagem em tela cheia ao tocar na foto.
   - **Gestão e Mapa (`StatusPicker` e `MapaScreen`):**
     - Valide que o gestor consegue alternar status incluindo **Prioritária**.
     - Valide que `MapaScreen` renderiza os marcadores corretamente com mocks de coordenadas e **não quebra (crash)** caso a permissão de localização seja negada ou o componente de mapa lance erro (testando o fallback/ErrorBoundary).
```

---

## Prompt 4 — Workflows do GitHub Actions com Teste no Link de Deploy

> **Objetivo:** Permitir rodar testes E2E / Smoke Tests automatizados diretamente contra a URL publicada na Vercel e na API do Render via GitHub Actions.

```
Atualize e crie workflows em `.github/workflows/` para executar a suíte completa de testes unitários/integração e adicionar uma opção dedicada para testar contra o **link de deploy** (Vercel + Render):

1. **Suíte de Testes E2E / Smoke contra URL de Deploy (`frontend/tests/e2e/` ou Playwright):**
   - Crie testes E2E leves e determinísticos (usando Playwright) que leem a variável de ambiente `BASE_URL` (padrão `https://sos-escola-5-p-copy.vercel.app`) e `API_URL` (padrão `https://sos-cidade-api.onrender.com`) e verificam:
     1. Healthcheck da API (`GET ${API_URL}/health` retorna status HTTP `200` com `"database":"ok"`).
     2. Carregamento da Home (`${BASE_URL}/`), botões de navegação para `/login` e `/cadastro`.
     3. Carregamento de `/login` e `/cadastro`, validando presença dos campos e ordem correta do aceite de termos após a senha.
     4. Proxy `/api/backend/health` respondendo pelo próprio domínio do frontend (validando que o proxy same-origin na Vercel está ativo).
     5. Cadastro de usuário temporário de teste, login com redirecionamento autenticado e exclusão da própria conta via fluxo LGPD (`DELETE /users/me`) para não deixar lixo no banco de produção.

2. **Workflow `.github/workflows/deploy-smoke-tests.yml`:**
   - Configure o gatilho `workflow_dispatch` com inputs selecionáveis na interface do GitHub Actions:
     - `deploy_url`: string (default: `https://sos-escola-5-p-copy.vercel.app`, descrição: `URL do Frontend publicado na Vercel`)
     - `api_url`: string (default: `https://sos-cidade-api.onrender.com`, descrição: `URL da API publicada no Render`)
     - `run_e2e_auth`: boolean (default: `true`, descrição: `Executar fluxo completo de cadastro, login e exclusão LGPD no deploy`)
   - Configure também acionamento opcional em `deployment_status` (quando um deploy da Vercel concluir com `state == 'success'`, usando `github.event.deployment_status.target_url`).
   - Garanta que o workflow instale o Playwright, execute os testes contra `deploy_url` e publique o relatório HTML como artifact em caso de falha.

3. **Atualização do CI Principal (`.github/workflows/ci.yml`):**
   - Garanta que o CI padrão rode em paralelo os jobs `backend-tests`, `frontend-tests` (incluindo o teste de consistência de bairros) e `mobile-tests` (`npm test` em `mobile/`).
```

---

## Sequência Sugerida entre os Seus Chats do Copilot

1. **Chat de Design / UX (`PLANO-USABILIDADE-UX-CORRECOES-COPILOT.md`):** Conclua a aplicação dos Prompts 1 a 4 (telas de login/cadastro, home, perfil LGPD, lightbox de imagens, prioridade e bairros).
2. **Chat de Testes (`PLANO-TESTES-QUALIDADE-CI-COPILOT.md`):** Rode o `Prompt 0` para mapear o estado pós-alterações e execute os `Prompts 1 a 4`, validando tanto localmente (`npm test`) quanto no GitHub Actions apontando para `https://sos-escola-5-p-copy.vercel.app`.
3. **Build do APK:** Com todos os testes passando (inclusive a blindagem do mapa e bairros no mobile), gere o novo APK via `eas build --platform android --profile preview`.
4. **Chat de Segurança:** Documente a aderência aos 4 Pilares da Segurança da Informação (Confidencialidade, Integridade, Disponibilidade e Autenticidade/Não-repúdio) já incorporando o autoatendimento LGPD, cookies same-origin e auditoria validados nos testes.