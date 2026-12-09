import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';

export type AuditEntry = {
  entity: 'Denuncia' | 'User';
  entityId: number;
  action: 'UPDATE_SITUACAO' | 'UPDATE_PRIORITY' | 'DELETE_DENUNCIA' | 'CREATE_GESTOR' | 'DELETE_USER' | 'DELETE_USER_SELF';
  actorId: number;
  actorRole: 'DENUNCIANTE' | 'GESTOR';
  previousValue?: string;
  newValue?: string;
};

export class AuditService {
  async record(
    entry: AuditEntry,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    await client.auditLog.create({
      data: {
        entity: entry.entity,
        entityId: entry.entityId,
        action: entry.action,
        actorId: entry.actorId,
        actorRole: entry.actorRole,
        previousValue: entry.previousValue,
        newValue: entry.newValue,
      },
    });
  }

  async listLatest(limit = 100) {
    const safeLimit = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 100) : 100;
    return prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: safeLimit,
    });
  }
}
