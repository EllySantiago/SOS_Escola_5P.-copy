# Plano de Auditoria e Execução — Usabilidade, UX, LGPD e Consistência (Web + Mobile)

Este documento reúne um **Prompt de Diagnóstico (Checagem)** e **Prompts de Execução** divididos em etapas independentes para serem enviados ao GitHub Copilot (Agent/Edit mode) no repositório `SOS_Escola_5P.-copy`.

---

## Resumo dos Problemas Mapeados

1. **Autoatendimento LGPD e Perfil Próprio (Web e Mobile):** O botão de lixeira na listagem de gestores é apenas uma exclusão administrativa entre pares. Falta uma tela/modal de **"Meu Perfil / Privacidade"** acessível pelo avatar no cabeçalho (`user-nav.tsx`) onde qualquer usuário autenticado (`DENUNCIANTE` ou `GESTOR`) possa visualizar seus dados, exportar/consultar consentimento e **excluir a própria conta e dados pessoais** (`DELETE /users/me` ou endpoint equivalente), além de deixar evidente a criação de novos gestores.
2. **Visualização de Imagens das Denúncias:** Ao abrir uma denúncia, as imagens anexadas (base64 ou URLs) não abrem em tamanho legível/lightbox, dificultando a análise do gestor e a conferência do denunciante.
3. **Marcação de Prioridade / Status das Denúncias:** O seletor de status (`edit-status-cell.tsx` e mobile `StatusPicker.tsx`) permite alternar apenas entre `PENDENTE` e `CONCLUIDA` (ou `EM_ANALISE`), sem suporte completo ao ciclo de vida incluindo marcação de **Prioridade** (ex.: `PRIORITARIA` / `URGENTE` ou flag `prioridade` refletida na sidebar `"OCORRÊNCIAS PRIORITÁRIAS"` e no mapa).
4. **Divergência de Bairros entre Frontend e Mobile:** A lista de bairros do Recife aceitos no formulário web (`frontend/src/components/form-denuncias.tsx` / validações) diverge da lista em `mobile/src/constants/bairros.ts` e/ou do backend, causando rejeição ou inconsistência nos filtros e no mapa.
5. **Mapa no APK Android (Mobile):** O APK fechava ao abrir a tela de mapa (`MapaScreen.tsx`) por ausência de `android.config.googleMaps.apiKey` no `mobile/app.json` e tratamento de fallback caso a chave ou permissão falhe.
6. **Redesign da Tela Inicial (`/`), Login (`/login`) e Cadastro (`/cadastro`):**
   - **Tela de Login e Cadastro:** Atualmente dividem a mesma tela lado a lado, e o checkbox *"Li e concordo com os Termos de Uso e a Política de Privacidade"* está posicionado **entre** os campos `Email` e `Senha`, quebrando o fluxo visual. Deve-se separar em duas rotas/telas distintas (`/login` e `/cadastro`, com links de alternância entre elas) e mover o aceite dos Termos para **após o campo Senha**, imediatamente acima do botão de envio.
   - **Tela Inicial (`frontend/src/app/page.tsx`):** Reorganizar a hierarquia visual, alinhamento de cards, espaçamento, contraste e chamadas para ação (CTAs) mantendo a identidade institucional (Prefeitura do Recife / CESAR School).

---

## Prompt 0 — Checagem e Auditoria Completa (Rode este primeiro no Copilot)

> **Instrução:** Copie e cole o bloco abaixo no chat do Copilot antes de pedir alterações de código, para que ele mapeie todos os arquivos afetados e valide os contratos do backend.

```text
Atue como Engenheiro Full-Stack Sênior e Especialista em UX/UI. Faça uma auditoria completa neste repositório (backend, frontend Next.js e mobile Expo) sem alterar arquivos ainda, respondendo com um relatório técnico objetivo sobre os 6 pontos abaixo:

1. **Perfil Próprio e Exclusão de Dados (LGPD):**
   - Verifique em `backend/src/routes/user.routes.ts`, `user.controller.ts` e `user.service.ts` quais endpoints existem para o próprio usuário consultar ou excluir sua conta (`DELETE /users/me` ou `DELETE /users/:id`).
   - Verifique em `frontend/src/components/user-nav.tsx` e nas telas do denunciante e gestor se existe interface de "Meu Perfil" com botão de exclusão da própria conta, e por que a criação de gestor pode falhar ou ficar pouco visível.

2. **Imagens nas Denúncias:**
   - Inspecione `frontend/src/components/description-cell.tsx`, `denunciante-data-table.tsx`, `gestor-data-table.tsx` e `mobile/src/screens/routes/denunciante/DetalheDenunciaScreen.tsx` para identificar como o campo `imagens` é parseado e renderizado, e por que as imagens não abrem em modal/lightbox ampliado.

3. **Status e Prioridade de Denúncias:**
   - Verifique no `backend/prisma/schema.prisma`, `denuncia.service.ts`, `frontend/src/components/edit-status-cell.tsx`, `app-sidebar-gestor.tsx` ("OCORRÊNCIAS PRIORITÁRIAS") e `mobile/src/constants/situacao.ts` quais valores de `situacao` (e/ou campo de prioridade) existem no banco e por que o frontend/mobile não permite marcar uma denúncia como prioritária.

4. **Divergência de Bairros (Web vs Mobile vs Backend):**
   - Compare todas as listas de bairros em `frontend/` (busque por bairros do Recife como Boa Viagem, Várzea, etc.), `mobile/src/constants/bairros.ts` e validações no `backend/src/`. Liste exatamente quais bairros estão faltando ou escritos de forma diferente entre as plataformas.

5. **Mapa no Mobile (APK):**
   - Verifique `mobile/app.json`, `mobile/eas.json` e `mobile/src/screens/routes/gestor/MapaScreen.tsx` para confirmar a configuração de `android.config.googleMaps.apiKey` e o comportamento quando a chave não está definida em runtime.

6. **Layout da Home (`/`), Login e Cadastro:**
   - Analise `frontend/src/app/page.tsx`, `frontend/src/app/login/page.tsx`, `frontend/src/components/login-form.tsx` e `frontend/src/components/register-form.tsx`. Confirme a ordem atual dos inputs (onde o `ConsentAgreement` está entre Email e Senha) e mapeie todas as referências/redirecionamentos para `/login` no `middleware.ts` e nos componentes para separar `/login` e `/cadastro` com segurança.
```

---

## Prompt 1 — Redesign de Usabilidade: Tela Inicial (`/`), Login (`/login`) e Cadastro (`/cadastro`)

> **Objetivo:** Corrigir a ordem dos campos (termo de aceite após a senha), separar Login e Cadastro em telas dedicadas e melhorar a organização visual da Home.

```text
Implemente as melhorias de UX/UI na tela inicial e nos fluxos de autenticação do `frontend`:

1. **Corrigir ordem dos campos em `login-form.tsx` e `register-form.tsx`:**
   - Mova o componente de aceite de Termos de Uso e Política de Privacidade (`ConsentAgreement`) para **depois** do campo `Senha`, posicionado logo acima do botão de submit (`Entrar` / `Cadastrar`).
   - Garanta que a ordem dos campos no cadastro seja: `Nome Completo` → `Email` → `Senha` → `Aceite de Termos` → `Botão Cadastrar`.
   - Garanta que a ordem dos campos no login seja: `Email` → `Senha` → `Aceite de Termos` → `Botão Entrar`.

2. **Separar Login e Cadastro em duas telas distintas:**
   - Transforme `frontend/src/app/login/page.tsx` em uma tela focada exclusivamente no formulário de **Login**, centralizado em um card limpo e bem estruturado, com um link claro na parte inferior: *"Ainda não tem conta? Cadastre-se"*, apontando para `/cadastro`.
   - Crie a rota `frontend/src/app/cadastro/page.tsx` dedicada exclusivamente ao formulário de **Cadastro**, com o mesmo padrão visual e um link inferior: *"Já possui uma conta? Faça login"*, apontando para `/login`.
   - Atualize `frontend/src/middleware.ts` e quaisquer links internos para garantir que `/cadastro` seja rota pública acessível sem autenticação.

3. **Melhorar o layout e organização visual da Tela Inicial (`frontend/src/app/page.tsx`):**
   - Reorganize a página inicial com hierarquia visual clara:
     - **Header:** Logo institucional à esquerda e botões de ação bem alinhados à direita (`Entrar` e `Criar Conta`).
     - **Hero Section:** Título principal legível, subtítulo objetivo, CTA primário (`Fazer uma Denúncia`) e secundário (`Acompanhar Protocolo / Entrar`), com imagem/ilustração equilibrada em grid responsivo.
     - **Seção "Como Funciona":** 3 passos numerados em cards alinhados com altura uniforme (`1. Relate o Problema`, `2. Acompanhe o Protocolo`, `3. Resolução pela Prefeitura`).
     - **Seção de Categorias Atendidas:** Grid simétrico com ícones padronizados, espaçamento consistente e contraste acessível.
     - **Bloco de Privacidade / LGPD:** Destaque limpo explicando a proteção de identidade do denunciante.
   - Mantenha a paleta de cores institucional azul (`#1669BB`) e os logotipos oficiais presentes em `public/homepage-assets/`.
```

---

## Prompt 2 — Perfil Próprio, Autoatendimento LGPD (Excluir Próprios Dados) e Criação de Gestor

> **Objetivo:** Permitir que tanto Denunciante quanto Gestor acessem seu próprio perfil para excluir seus próprios dados (LGPD), além de garantir que o fluxo de criação de novo gestor funcione perfeitamente.

```text
Implemente o autoatendimento de Perfil e Exclusão de Próprios Dados (LGPD) no backend e frontend, além de revisar o fluxo de criação de gestor:

1. **Backend (`backend/src/`):**
   - Garanta que exista uma rota autenticada `DELETE /users/me` (acessível tanto para `DENUNCIANTE` quanto para `GESTOR`) que:
     - Valide a sessão/token do usuário autenticado.
     - Impeça a exclusão apenas se for o último usuário `GESTOR` ativo do sistema (retornando erro claro `400` explicando que deve haver ao menos um gestor).
     - Exclua ou anonimize os dados pessoais do usuário conforme a LGPD, registrando o evento no `AuditService` e limpando os cookies de sessão na resposta.
   - Verifique também `POST /users` ou `POST /users/gestor` para garantir que um gestor autenticado consiga criar outro usuário `GESTOR` sem erros de validação ou CSRF.

2. **Frontend — Tela/Modal "Meu Perfil e Privacidade" (`frontend/src/`):**
   - No menu do avatar do cabeçalho (`frontend/src/components/user-nav.tsx`), adicione a opção **"Meu Perfil e Dados (LGPD)"** visível tanto no layout do Denunciante quanto no layout do Gestor.
   - Crie o componente/página de Perfil exibindo:
     - Nome completo, e-mail, perfil de acesso (`Denunciante` ou `Gestor`) e status do aceite dos Termos de Uso / Política de Privacidade.
     - Seção **"Privacidade e Exclusão de Conta (LGPD)"** com um botão vermelho **"Excluir Minha Conta e Meus Dados"**, que abre um modal de confirmação exigindo confirmação explícita antes de chamar `DELETE /users/me`, limpar o `useAuthStore` e redirecionar para `/login`.

3. **Frontend — Criação de Novo Gestor (`frontend/src/components/criar-gestor-modal.tsx` e `gestores/page.tsx`):**
   - Verifique por que a criação de novo gestor pode não aparecer ou falhar em alguns estados de tela; garanta que o botão **"Criar Usuário Gestor"** fique sempre visível e funcional na página `/gestores` e que após criar o gestor a tabela seja atualizada automaticamente com feedback via toast.
```

---

## Prompt 3 — Visualizador de Imagens (Lightbox) e Marcação de Prioridade nas Denúncias

> **Objetivo:** Permitir ampliar/abrir corretamente todas as imagens anexadas nas denúncias e permitir marcar/desmarcar denúncias como **Prioritárias**.

```text
Corrija a visualização de imagens anexadas e implemente o suporte completo à marcação de prioridade nas denúncias (backend, frontend e mobile):

1. **Visualização Ampliada de Imagens (Frontend e Mobile):**
   - No `frontend` (`description-cell.tsx` e nas tabelas `gestor-data-table.tsx` e `denunciante-data-table.tsx`):
     - Corrija o parse e a renderização do campo `imagens` (suportando tanto array JSON de strings base64 `data:image/...` quanto URLs).
     - Exiba miniaturas clicáveis das fotos anexadas; ao clicar em qualquer miniatura, abra um **Modal Lightbox** centralizado exibindo a imagem em tamanho grande, com botões de navegação (`Anterior` / `Próxima`) quando houver múltiplas fotos e opção de fechar (`Esc` ou botão `X`).
   - No `mobile` (`DetalheDenunciaScreen.tsx`):
     - Permita tocar em qualquer imagem anexada para abri-la em tela cheia (`Modal` com zoom/visualização completa).

2. **Marcação de Prioridade nas Denúncias:**
   - Verifique no `backend` (`schema.prisma`, `denuncia.service.ts` e `denuncia.controller.ts`) como o status/situação é validado ao atualizar uma denúncia (`PATCH /denuncias/:id/situacao` ou `PATCH /denuncias/:id`).
   - Adicione suporte explícito ao status/marcação de **Prioritária** (ex.: incluir `PRIORITARIA` nas situações aceitas ou adicionar campo booleano `prioritaria` sincronizado com o bloco `"OCORRÊNCIAS PRIORITÁRIAS"` da sidebar `app-sidebar-gestor.tsx` e com o destaque no mapa).
   - No `frontend` (`edit-status-cell.tsx` e `gestor-data-table.tsx`):
     - Atualize o seletor de ações/status do gestor para permitir escolher entre **Pendente**, **Em Análise**, **Prioritária** e **Concluída** (ou botão dedicado de toggle "Marcar como Prioritária"), com badge visual de destaque (ex.: vermelho/âmbar) e atualização imediata na sidebar `"OCORRÊNCIAS PRIORITÁRIAS"`.
   - No `mobile` (`StatusPicker.tsx` e `situacao.ts`):
     - Sincronize as mesmas opções de status/prioridade no painel do gestor mobile.
```

---

## Prompt 4 — Unificação da Lista de Bairros (Frontend + Mobile + Backend) e Blindagem do Mapa Mobile

> **Objetivo:** Eliminar a divergência de bairros entre web e app, e garantir que o mapa no APK Android nunca feche o aplicativo.

```text
Padronize a lista de bairros do Recife em todo o projeto e blinde a tela de mapa do aplicativo mobile:

1. **Unificar Lista Oficial de Bairros (Backend, Frontend e Mobile):**
   - Compare as listas de bairros existentes em `mobile/src/constants/bairros.ts`, `frontend/` e `backend/`.
   - Crie uma lista única, ordenada alfabeticamente e completa dos bairros oficiais do Recife, replicando exatamente os mesmos nomes e acentuação em:
     - `backend/src/constants/bairros.ts` (usado na validação de criação/filtro de denúncias),
     - `frontend/src/constants/bairros.ts` (usado no `form-denuncias.tsx` e nos filtros do gestor/mapa),
     - `mobile/src/constants/bairros.ts` (usado no `BairroSelector.tsx` e filtros).
   - Escreva um teste automatizado simples garantindo que os arrays de bairros do frontend e mobile sejam idênticos.

2. **Blindagem do Mapa no Mobile (`mobile/app.json` e `MapaScreen.tsx`):**
   - Em `mobile/app.json`, garanta que `expo.android.config.googleMaps.apiKey` esteja estruturado corretamente (lendo de variável de ambiente via `app.config.js` ou placeholder documentado para o build EAS, evitando crash nativo por ausência da meta-data `com.google.android.geo.API_KEY` no `AndroidManifest.xml`).
   - Em `mobile/src/screens/routes/gestor/MapaScreen.tsx`, adicione um ErrorBoundary / fallback amigável caso o provedor de mapas falhe ou a permissão de localização seja negada, impedindo que o aplicativo feche inesperadamente no Android.
```

---

## Ordem Recomendada de Execução

1. Rode o **Prompt 0** no Copilot e revise o diagnóstico retornado.
2. Aplique o **Prompt 1** (Redesign Home + Login/Cadastro separados + Termos após a senha) e faça `git push` para validar na Vercel.
3. Aplique o **Prompt 2** (Perfil próprio + Exclusão LGPD + Criação de Gestor) e o **Prompt 3** (Lightbox de imagens + Prioridade nas denúncias).
4. Aplique o **Prompt 4** (Bairros unificados + Blindagem do Mapa), configure sua chave do Google Maps no `mobile` e gere o novo APK via `eas build --platform android --profile preview`.