jest.mock('../../src/lib/prisma', () => ({
  prisma: {
    denuncia: {
      updateMany: jest.fn(),
      count: jest.fn(),
    },
  },
}));

jest.mock('../../src/lib/redis', () => ({
  redisKeys: jest.fn(async () => []),
  redisDel: jest.fn(async () => undefined),
}));

jest.mock('node-cron', () => ({
  __esModule: true,
  default: { schedule: jest.fn() },
}));

import { prisma } from '../../src/lib/prisma';
import { anonimizarDenunciasExpiradas } from '../../src/jobs/cron';

describe('retenção LGPD', () => {
  afterEach(() => {
    jest.clearAllMocks();
    delete process.env.DATA_RETENTION_DAYS;
  });

  it('anonimiza apenas denúncias finalizadas antigas', async () => {
    process.env.DATA_RETENTION_DAYS = '180';
    (prisma.denuncia.updateMany as jest.Mock).mockResolvedValue({ count: 2 });
    const now = new Date('2026-12-08T12:00:00.000Z');

    await anonimizarDenunciasExpiradas(now);

    expect(prisma.denuncia.updateMany).toHaveBeenCalledWith({
      where: {
        situacao: 'Finalizada',
        updatedAt: { lt: new Date('2026-06-11T12:00:00.000Z') },
      },
      data: {
        userId: null,
        nomeDenunciante: '',
        imagens: null,
        identificacao: false,
      },
    });
  });
});
