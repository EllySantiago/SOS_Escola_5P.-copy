# Segurança e LGPD — resumo

Revisão estática do checkout local em 25/11/2026. A pasta não tem `.git`; estes achados descrevem os arquivos locais, não confirmam a `main` pública.

## Histórico entre branches

- **21/09/2026:** análise inicial feita antes de integrar correções.
- **25/09/2026:** algumas correções estavam em uma branch secundária, não na branch de referência. Foram reaplicadas depois na branch de segurança.
- **24/11/2026:** consulta pública registrou que a integração entre branches ainda era parcial. Esse registro histórico foi mantido; não prova o estado atual do checkout.
- **25/11/2026:** a cópia local foi revisada novamente, mas sem histórico Git não foi possível identificar sua branch.

## O que já existe

- Senhas são armazenadas com hash. O backend exige segredo JWT e chave de criptografia definidos no ambiente.
- A API autentica as requisições e limita operações administrativas a gestores.
- Denunciantes consultam suas próprias denúncias; gestores podem consultar as ocorrências para administrá-las.
- Criação pública cria denunciante. Criar gestor usa rota separada, protegida para gestores.
- Aceites dos Termos de Uso e da Política de Privacidade são registrados com data e versão.
- Nome identificado e descrição da denúncia são criptografados no banco.
- Denúncia anônima não mostra nome nem identificador da conta na resposta, mas continua ligada à conta no banco para acompanhamento.

## Riscos e lacunas

1. **Mitigado — cache móvel.** Cache usa escopo por papel e usuário, remove imagens Base64 e dados pessoais de denúncias anônimas. Logout e expiração limpam todas as chaves `cache:*`.
2. **Mitigado — sessão mobile.** Android/iOS continuam usando SecureStore para token e papel local; o servidor valida JWT e autorização.
3. **Mitigado — OTA.** O hook ignora ambiente de desenvolvimento, usa trava contra concorrência e substitui Toast por `Alert.alert` com "Depois" e "Reiniciar agora".
4. **Mitigado — criptografia.** Nome, descrição e novas imagens são cifrados no banco; falhas controladas não vazam ciphertext.
5. **Mitigado — retenção.** Finalizadas com mais de 180 dias podem ser anonimizadas pela rotina LGPD comprovada por testes.
6. **Pendente — atendimento ao titular.** Autoexclusão de conta, canal formal e processo de resposta a incidentes permanecem fora da implementação acadêmica atual.
7. **Pendente — infraestrutura externa.** Publicação, HTTPS gerenciado, lojas e MFA dependem de infraestrutura/certificação externa.
8. **Limite LGPD.** O vínculo interno da conta pode permanecer em registros identificados; imagens e descrições podem conter dados revelados pelo próprio usuário.

## Conclusão simples

A homologação local encontrou cache isolado/minimizado, sessão nativa em SecureStore e fluxo OTA resiliente com `Alert.alert`. A suíte mobile passou com 52 testes. Retenção, criptografia, máquina de estados e trilha administrativa têm evidências locais automatizadas; publicação em lojas, HTTPS externo, canais de titulares e procedimento formal de incidentes continuam pendentes de infraestrutura/procedimento externo. Esta classificação é técnica, não parecer jurídico.

## Fontes principais

- Backend: `backend/src/controllers/auth.controller.ts`, `backend/src/controllers/denuncia.controller.ts`, `backend/src/services/denuncia.service.ts`.
- Web: `frontend/src/store/useAuthStore.ts`, `frontend/src/lib/api.ts`.
- Mobile: `mobile/src/store/useAuthStore.ts`, `mobile/src/services/secureStorage.ts`, `mobile/src/services/cacheService.ts`.
- Resumo das relações: [`RESUMO-ARQUITETURA-SEGURANCA.md`](../../../RESUMO-ARQUITETURA-SEGURANCA.md).
