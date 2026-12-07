# Avaliação Final - Grupo G8

O grupo G8 entregou o **S.O.S Cidade**, sistema de registro e acompanhamento de denúncias urbanas (zeladoria) no Recife. A solução tem um aplicativo Android/iOS em React Native/Expo (`mobile/`), uma API Express + Prisma/PostgreSQL com autenticação JWT e controle de acesso por perfil (`backend/`), e uma aplicação web Next.js (`frontend/`, apenas contexto, não pontuada). O mobile usa Zustand para estado global, persistência de sessão com SecureStore/AsyncStorage, cache offline, expo-updates e expo-notifications, com um APK de build EAS presente em `APKs/`.

## Membros

- DRIELLY SANTIAGO DOS SANTOS
- ALAN VITOR FERREIRA SOBRAL
- LUIZ HENRIQUE CAVALCANTI DE FREITAS
- PEDRO SOARES RANGEL
- JOÃO GUILHERME AIRES CHAGAS DE OLIVEIRA

## Tabela de Avaliação (Total: 4,0 pontos)

| Item | Acompanhamento | Máx | Nota | Evidência / Observações |
| :--- | :--- | :---: | :---: | :--- |
| 1. Estado global (Zustand: authStore e demandStore) | 06/11 | 0,25 | 0,25 | `mobile/src/store/useAuthStore.ts` e `mobile/src/store/useDenunciasStore.ts` (Zustand). Há `useAuthStore.subscribe` que limpa a lista ao sair da conta (fim de `useDenunciasStore.ts`). |
| 2. Cadastro, login/logout e perfis (Cidadão/Gestor) | 06/11 | 0,25 | 0,25 | Cadastro: `mobile/src/hooks/useCadastroUsuario.ts` chama `POST /users` (`backend/src/routes/user.routes.ts`). Login/logout: `useAuthStore.ts` chama `/auth/login` e `/auth/logout`. Perfis: `backend/src/services/user.service.ts` força `role: 'DENUNCIANTE'` no cadastro público; `mobile/src/hooks/useRoleGuard.ts` separa GESTOR/DENUNCIANTE. |
| 3. Sessão persistente, token nas requisições e rotas protegidas | 06/11 | 0,25 | 0,25 | Token em `expo-secure-store` (`mobile/src/services/secureStorage.ts`) e enviado como `Authorization: Bearer` em `mobile/src/services/http.ts`. Estado de login persistido com `zustand/persist` (`useAuthStore.ts`). Rotas protegidas nos layouts `mobile/app/(denunciante)/_layout.tsx`, `mobile/app/(gestor)/_layout.tsx` e `mobile/app/(public)/_layout.tsx` via `useRoleGuard`. Backend: `backend/src/middlewares/auth.middleware.ts` e `authorize.middleware.ts`. Ressalva: logout não invalida o JWT no servidor (`backend/src/controllers/auth.controller.ts` só limpa o cookie; JWT de 24h). |
| 4. CRUD de demandas integrado à API REST com banco | 06/11 | 0,25 | 0,25 | `mobile/src/services/denunciaService.ts` (list/create/update/delete) → `backend/src/routes/denuncia.routes.ts` → `denuncia.service.ts` → Prisma (`backend/prisma/schema.prisma`, modelo `Denuncia`, PostgreSQL). Não encontrei dados mockados no código de produção do mobile. |
| 5. Notificações (Expo Notifications) ligadas ao fluxo da demanda | 13/11 | 0,25 | 0,125 | `mobile/src/services/notifications.ts` usa `scheduleNotificationAsync` com `trigger: null`, ou seja, notificação **local**. Ela só dispara em `useDenunciasStore.ts` quando a lista do denunciante é recarregada e detecta mudança de situação, ou quando o gestor atualiza no próprio aparelho (`updateDenuncia`, que notifica o aparelho do gestor). Não há push token, registro no backend nem envio pelo servidor (`grep` de push/expo em `backend/src` sem resultados). O próprio `mobile/README.md` admite isso. |
| 6. Integração com Segurança (acesso) e Dados (métricas no painel do gestor) | 13/11 | 0,25 | 0,125 | Segurança: controle de acesso efetivo no backend (`authorize('GESTOR')` em `denuncia.routes.ts`; `getDenunciaById` restringe ao dono em `denuncia.service.ts`). Dados: `mobile/src/screens/routes/gestor/DashboardScreen.tsx` mostra total, em andamento, resolvidos, tempo médio, distribuição por tipo e por situação (`mobile/src/utils/metricas.ts`). Porém as métricas são calculadas sobre a **primeira página** carregada (limit 50): `contarDenuncias` usa `denuncias.length`, e o `meta.total` do backend não é usado. Com mais de 50 denúncias, os números estão errados. |
| 7. Filtros por categoria/tipo, região e status integrados à API | 13/11 | 0,25 | 0,25 | `mobile/src/components/denuncia/FiltroBar.tsx` → `useDenunciasStore.setFiltros` → `denunciaService.addFilters` (query params). Backend aceita valores múltiplos (`backend/src/controllers/denuncia.controller.ts`, `queryFilter`; `denuncia.repository.ts`, `buildWhere`). Ressalva: opções de Tipo e Região são montadas só a partir dos registros já carregados (`useDenunciasStore.ts`, `opcoes`). |
| 8. Configuração EAS e primeiro build (APK) | 13/11 | 0,25 | 0,25 | `mobile/eas.json` (perfis development, preview com APK, production com AAB), `mobile/app.json` (`extra.eas.projectId`, bundle/package `com.soscidade.mobile`). APK em `APKs/G8_sos-escola.apk` (122 MB). O bundle JS do APK contém "S.O.S Cidade" e `sos-cidade-api.onrender.com`, o que confirma que é build deste projeto. Nome do arquivo não segue o padrão `G8-*.apk`. |
| 9. Atualizações OTA com expo-updates | 20/11 | 0,25 | 0,25 | `mobile/app.json` (bloco `updates` com URL do projeto, `runtimeVersion.policy: appVersion`), `expo-updates` em `mobile/package.json`, hook `mobile/src/hooks/useAtualizacaoOTA.ts` (verifica, baixa e pede reinício). Não há evidência no repositório de que um `eas update` tenha sido publicado; isso exige o painel do EAS. |
| 10. Modo offline básico / cache local (AsyncStorage) | 20/11 | 0,25 | 0,25 | `mobile/src/services/cacheService.ts` (cache de listas por usuário/página/filtro). `useDenunciasStore.ts` usa o cache quando `response.offline` e exibe `offline`/`cachedAt`. Sessão persistida em AsyncStorage (`useAuthStore.ts`). Cache apagado no logout e na expiração. Ressalva: AsyncStorage não é criptografado (documentado pelo próprio grupo). |
| 11. Loading, validação de formulários e erros de comunicação | 20/11 | 0,25 | 0,25 | Loading: `mobile/src/components/feedback/LoadingState.tsx` nos layouts de rota. Validação: `mobile/src/utils/validation.ts` (login, cadastro, denúncia), usada em `RegisterScreen.tsx`, `LoginScreen.tsx` e `useDenunciaForm.ts`. Erros: `mobile/src/utils/apiErrors.ts`, timeout de 15 s e classificação de offline/sessão expirada em `mobile/src/services/http.ts`; `ErrorState` e `OfflineBanner` em `mobile/src/components/feedback/`. |
| 12. Organização arquitetural (rotas, componentes, serviços, stores, tipos) | 20/11 | 0,25 | 0,125 | Separação clara: `mobile/app/` (rotas), `src/screens/`, `src/components/`, `src/hooks/`, `src/services/`, `src/store/`, `src/types/`, `src/constants/`. Ressalvas: artefatos gerados commitados (`mobile/.tsupgrader/runtime-validation/dist/` com bundle web, `mobile/.expo/web/`); documentação duplicada (`mobile/docs/`, `mobile/testes/`, `tests/mobile/`); `mobile/LEIA-ME-ACOMPANHAMENTO.md` cita `mobile/src/lib/api.ts` e `apiCall`, que não existem mais. |
| 13. Refinamento de UX/UI com GlueStack UI e/ou NativeWind | 27/11 | 0,25 | 0,125 | Há refinamento visual (tema em `mobile/src/constants/theme.ts`, `ScreenHeader`, `StatCard`, `Chip`), mas NativeWind está instalado e configurado (`global.css`, `tailwind.config.js`) e **não é usado**: zero ocorrências de `className` em `mobile/app` e `mobile/src`; 33 arquivos usam `StyleSheet.create`. GlueStack não aparece no projeto. |
| 14. Fluxo end-to-end (cadastro/login → denúncia com foto e GPS → acompanhamento/filtros → status pelo gestor → notificação ao cidadão) | 27/11 | 0,25 | 0,125 | Fluxo implementado em código: `NovaDenunciaScreen.tsx` com `FotosPicker.tsx` (câmera/galeria, até 4 fotos em base64) e `LocalizacaoButton.tsx`; `DenunciasScreen.tsx` com `StatusPicker` e `updateDenuncia`. Ressalvas: GPS não é persistido (só o bairro, obtido por geocodificação reversa; `Denuncia` não tem latitude/longitude em `schema.prisma`); a notificação ao cidadão é local e depende de ele atualizar a lista. Não foi possível executar o fluxo. |
| 15. Build final empacotado (APK/IPA) gerado e executável | 27/11 | 0,25 | 0,25 | Evidência: `APKs/G8_sos-escola.apk` é um ZIP válido com `classes.dex`, `AndroidManifest.xml`, `resources.arsc` e `libexpo-updates.so`; contém o bundle do app. Configuração de build em `mobile/eas.json` e instruções em `mobile/README.md`. A execução em aparelho não foi verificada (ver "Itens não verificados"). |
| 16. Repositório documentado (README, variáveis de ambiente, banco, endpoints, vídeo) | 27/11 | 0,25 | 0,125 | Documentação forte: `README.md` (raiz) e `mobile/README.md` com execução, `EXPO_PUBLIC_API_URL`; `backend/.env.example` com `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `DATA_ENCRYPTION_KEY`; Prisma/migrations em `backend/prisma/`; Swagger em `backend/src/swagger.json`, servido em `/api-docs` (`backend/src/app.ts`), com `/auth`, `/users` e `/denuncias`. **Falta o vídeo**: o README não tem link de screencast; `docs/GRAVACAO-SCREENCAST.md` é um roteiro, não o vídeo. |
| **TOTAL** | | **4,00** | **3,25** | |

## Pontos Positivos

- `mobile/src/services/http.ts`: cliente HTTP centralizado com Bearer do SecureStore, timeout de 15 s, distinção entre offline, sessão expirada e erro de API, e tratamento de 403 só quando o token realmente venceu.
- `mobile/src/store/useDenunciasStore.ts` e `mobile/src/services/cacheService.ts`: cache offline por usuário, página e filtro, com limpeza da lista em memória e do cache ao sair da conta.
- `backend/src/services/denuncia.service.ts` e `backend/src/repositories/denuncia.repository.ts`: filtros multivalor, paginação com `meta.total`, criptografia de descrição e nome, e restrição de `GET /denuncias/:id` ao dono ou ao gestor.
- `mobile/app.json` e `mobile/eas.json`: configuração completa de EAS, OTA e permissões de câmera e localização, com APK que contém o bundle deste projeto (`APKs/G8_sos-escola.apk`).
- `backend/src/swagger.json` servido em `/api-docs` e `backend/.env.example` com as variáveis de ambiente documentadas.

## Pontos de Melhoria / Pendências

- **Notificações remotas inexistentes.** Não há registro de push token nem envio pelo servidor (`backend/src`). Em `mobile/src/store/useDenunciasStore.ts` (linhas ~166-169), a notificação disparada por `updateDenuncia` chega ao aparelho do gestor, não ao do cidadão. Para cumprir o item 5 de fato, é preciso registrar o token (`expo-notifications`), salvar no `User` e disparar o push no `PATCH /denuncias/:id` (`backend/src/controllers/denuncia.controller.ts`).
- **Painel do gestor com métricas de uma página.** `mobile/src/screens/routes/gestor/DashboardScreen.tsx` usa `denuncias.length` e a lista de 50 itens. O correto é usar `meta.total` ou criar um endpoint de métricas agregadas no backend (total, distribuição por tipo e tempo médio calculados no banco).
- **GPS não persistido.** `backend/prisma/schema.prisma` (modelo `Denuncia`) não tem latitude/longitude. `mobile/src/components/denuncia/LocalizacaoButton.tsx` só resolve o bairro. Adicionar `latitude`/`longitude` ao modelo e ao payload em `useDenunciaForm.ts`.
- **Vídeo demonstrativo ausente** no README (`README.md` da raiz e `mobile/README.md`).
- **NativeWind instalado e não usado.** Ou usar `className` nas telas, ou remover a dependência e o `global.css` para não sugerir uso.
- **Logout não revoga o JWT.** `backend/src/controllers/auth.controller.ts` apenas limpa o cookie; o token continua válido por 24 h se for copiado. Implementar lista de revogação ou tokens de curta duração com refresh.
- **Artefatos e web no repositório.** `mobile/.tsupgrader/runtime-validation/dist/` e `mobile/.expo/web/` estão commitados. `mobile/app.json` tem bloco `web`, `mobile/package.json` tem script `web` e `react-native-web`. O `AGENTS.md` proíbe build web do app mobile.
- **Filtros de Tipo e Região incompletos.** As opções vêm dos itens já carregados (`useDenunciasStore.ts`, `opcoes`). Deveriam vir de um endpoint de catálogo ou de agregação no backend.
- **Documentação desatualizada.** `mobile/LEIA-ME-ACOMPANHAMENTO.md` cita `mobile/src/lib/api.ts` e `apiCall`, que não existem mais.
- **Validação de domínio no backend.** `PATCH /denuncias/:id` aceita qualquer string em `situacao` (`denuncia.controller.ts`, método `update`). Deveria validar contra `SITUACOES`.
- **Nome do APK.** `APKs/G8_sos-escola.apk` não segue o padrão `G8-*.apk` pedido pela disciplina.
- **Documentação com duplicação.** `mobile/docs/`, `mobile/testes/` e `tests/mobile/` têm documentos sobrepostos.

## Itens não verificados

- **Publicação de OTA** (`eas update`) no projeto EAS `114df36c-...`. Só há configuração no repositório.
- **Build EAS** (logs, status e link). Não há logs de build no repositório.
- **Backend em produção** (`https://sos-cidade-api.onrender.com`): disponibilidade, banco e Redis não foram testados.
- **Link do APK** na pasta do Google Drive citada no `README.md`: não foi acessado.
- **Execução dos testes** (Jest, Playwright). Não foram executados, conforme a regra de somente leitura.
- **Vídeo**: não há link para verificar.
