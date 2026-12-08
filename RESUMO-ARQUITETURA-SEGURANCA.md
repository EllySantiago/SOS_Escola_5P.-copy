# Resumo: arquitetura, relações e segurança

Revisão estática do checkout local em 25/11/2026. A pasta não tem `.git`; portanto, este documento descreve os arquivos presentes, não garante que sejam iguais à `main` pública de Kayky. Veja a [avaliação detalhada de segurança](mobile/docs/seguranca/seguranca-lgpd.md) e o [índice de documentos mobile](mobile/docs/README.md).

## Como as partes trabalham juntas

```text
Aplicativo Expo / React Native ─┐
                                ├─ HTTP/JSON ─> API Express ─> PostgreSQL
Frontend web Next.js ───────────┘                  └────────> Redis (cache)
```

- **Mobile:** organiza as telas com Expo Router e chama serviços HTTP. Android/iOS guardam o token no SecureStore; listas podem ser lidas de um cache local AsyncStorage quando a rede falha.
- **Frontend web:** usa páginas Next.js, stores de sessão e chamadas HTTP para a mesma API. O servidor web e o aplicativo móvel compartilham o contrato de usuários e denúncias.
- **Backend:** aplica autenticação e autorização, executa as regras de negócio, protege alguns campos com criptografia e acessa PostgreSQL. Redis é cache operacional, não a fonte oficial dos dados.
- **Fluxo de denúncia:** o app ou o site envia dados para a API; a API associa a denúncia ao usuário autenticado, grava no banco e devolve dados para acompanhamento. Uma denúncia anônima esconde nome e identificador nas respostas, mas mantém a associação interna com a conta.
- **Workflows:** GitHub Actions executa testes unitários, API, smoke web, regressão completa e integração HTTP mobile-backend. Não há automação de interface nativa Android/iOS.

## Curadoria: divergências relevantes encontradas

| Gravidade | Achado | Impacto e evidência |
|---|---|---|
| **Mitigado** | Máquina de estados e dados privilegiados. | `PATCH /denuncias/:id` aceita somente `Em Andamento -> Finalizada`. Criação ignora protocolo, situação, datas e autoria enviados pelo cliente. |
| **Mitigado** | Sessão web. | Login web usa cookie `HttpOnly`; o frontend não lê/grava o JWT e envia plataforma/CSRF; o middleware usa apenas sinalizadores não-sensíveis para UX. |
| **Mitigado** | Cache mobile isolado e minimizado. | Chaves usam `cache:v2:<papel>:<id>:<chave>`; imagens são removidas; denúncias anônimas não persistem nome nem userId; logout e expiração limpam o cache. |
| **Mitigado** | Criptografia em repouso de dados sensíveis. | Nome, descrição e novas imagens usam AES-256-GCM. JSON iniciado por `[` é aceito exclusivamente como registro legado de imagens. |
| **Mitigado** | Auditoria e revogação. | Eventos administrativos são registrados em `AuditLog`; logout revoga o `jti` no Redis com fallback em memória. |
| **Pendente** | Operação externa. | Deploy gerenciado, HTTPS, MFA, canais externos de titulares e processo formal de incidentes ainda exigem infraestrutura/validação externa. |

## O que já está protegido e o que isso não significa

- Senhas são armazenadas com hash e o backend exige segredo JWT e chave de criptografia definidos no ambiente.
- Rotas administrativas e leitura de denúncias passam por autenticação e verificações de perfil/autoria.
- O cadastro público cria denunciante; criação de gestor usa rota separada e autorizada.
- O app nativo armazena a sessão no SecureStore; o web e o cache de denúncias usam armazenamento acessível no dispositivo/navegador.
- Há registro de aceite dos documentos legais, mas isso, por si só, não prova conformidade completa com a LGPD.

**Homologação local:** backend unitário com 66 testes, mobile com 52 testes, API com 64 testes e integração PostgreSQL local foram executados. Frontend build passou; lint frontend permanece não verde por 23 erros globais. Os quatro pilares são considerados parcialmente atendidos, exceto Autenticidade, que foi comprovada localmente de forma integral para o escopo acadêmico. Publicação, HTTPS gerenciado, MFA, lojas e infraestrutura externa continuam limitações.

## Documentação por finalidade

Veja [`mobile/docs/`](mobile/docs/README.md) para a documentação organizada de integração, testes, segurança e acompanhamento.
