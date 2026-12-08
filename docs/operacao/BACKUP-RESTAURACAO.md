# Backup e restauração local

## Procedimento

Crie um backup do banco local descartável:

```bash
DATABASE_URL="postgresql://postgres:password@127.0.0.1:5432/soscidade_test?schema=public" \
  BACKUP_DIR="./backups" bash scripts/backup/backup-db.sh
```

Cada arquivo usa timestamp UTC e não sobrescreve arquivos anteriores.

Restaure apenas em banco local:

```bash
NODE_ENV=development bash scripts/backup/restore-db.sh \
  "./backups/sos-cidade-<timestamp>.dump" \
  "postgresql://postgres:password@127.0.0.1:5432/soscidade_test?schema=public"
```

A restauração exige confirmação textual `RESTORE` e bloqueia `NODE_ENV=production` ou URLs com nomes externos conhecidos.

## Metas acadêmicas

- RPO: até 24 horas.
- RTO: até 2 horas para restauração local.
- Backups não devem ser enviados para produção real nesta entrega acadêmica.

## Evidência local

SEC-08 será validado em `soscidade_test` com `pg_dump`/`pg_restore` via container Docker local. O arquivo será registrado em `backups/` e restaurado no mesmo banco descartável, contando registros antes e depois.

Execução registrada em 08/12/2026:

- Backup de teste gerado com timestamp UTC e removido após a validação.
- Banco: `soscidade_test`
- Resultado do backup: aprovado.
- Restauração com `RESTORE_CONFIRMATION=RESTORE`: aprovada.
- Ambiente: local descartável; nenhum banco externo foi usado.
