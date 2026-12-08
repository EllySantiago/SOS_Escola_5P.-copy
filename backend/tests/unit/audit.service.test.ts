jest.mock('../../src/lib/prisma', () => ({
  prisma: {
    auditLog: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
  },
}));

import { prisma } from '../../src/lib/prisma';
import { AuditService } from '../../src/services/audit.service';

describe('AuditService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('gera AuditLog administrativo sem dados pessoais da denúncia', async () => {
    await new AuditService().record({
      entity: 'Denuncia',
      entityId: 42,
      action: 'UPDATE_SITUACAO',
      actorId: 7,
      actorRole: 'GESTOR',
      previousValue: 'Em Andamento',
      newValue: 'Finalizada',
    });

    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        entity: 'Denuncia',
        entityId: 42,
        action: 'UPDATE_SITUACAO',
        actorId: 7,
        actorRole: 'GESTOR',
        previousValue: 'Em Andamento',
        newValue: 'Finalizada',
      },
    });
  });

  it('consulta somente a quantidade segura máxima de logs', async () => {
    await new AuditService().listLatest(500);

    expect(prisma.auditLog.findMany).toHaveBeenCalledWith({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  });
});
