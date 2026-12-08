import 'dotenv/config';

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  throw new Error('JWT_SECRET não configurado. Defina essa variável de ambiente antes de iniciar o servidor.');
}

const weakJwtSecrets = new Set([
  'supersecret123',
  'change-me',
  'change-me-to-a-very-long-random-secret',
  'mobile-backend-integration-secret',
]);

const weakEncryptionKeys = new Set([
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
]);

export function validateProductionSecrets(env: NodeJS.ProcessEnv = process.env): void {
  if (env.NODE_ENV !== 'production') return;

  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32 || weakJwtSecrets.has(env.JWT_SECRET)) {
    throw new Error('JWT_SECRET fraco ou padrão não permitido em produção.');
  }

  if (
    !env.DATA_ENCRYPTION_KEY
    || !/^[0-9a-fA-F]{64}$/.test(env.DATA_ENCRYPTION_KEY)
    || weakEncryptionKeys.has(env.DATA_ENCRYPTION_KEY.toLowerCase())
  ) {
    throw new Error('DATA_ENCRYPTION_KEY fraca ou padrão não permitida em produção.');
  }
}

validateProductionSecrets();

export const JWT_SECRET = jwtSecret;