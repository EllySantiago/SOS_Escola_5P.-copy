jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({
    $disconnect: jest.fn(),
  })),
}));

jest.mock('bcryptjs', () => ({
  hash: jest.fn(),
}));

jest.mock('../../src/lib/crypto', () => ({
  encrypt: jest.fn((value: string) => value),
}));

import { assertSeedAllowed } from '../../prisma/seed';

describe('seed de desenvolvimento', () => {
  it('bloqueia seed em produção sem autorização explícita', () => {
    expect(() => assertSeedAllowed({
      NODE_ENV: 'production',
    })).toThrow('Seed bloqueado em produção');
  });

  it('permite seed em produção somente com ALLOW_PROD_SEED=true', () => {
    expect(() => assertSeedAllowed({
      NODE_ENV: 'production',
      ALLOW_PROD_SEED: 'true',
    })).not.toThrow();
  });

  it('permite seed em desenvolvimento', () => {
    expect(() => assertSeedAllowed({
      NODE_ENV: 'development',
    })).not.toThrow();
  });
});
