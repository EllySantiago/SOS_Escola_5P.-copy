import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';

export class UserRepository {
  async findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  }

  async findProfileById(id: number) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        termsAcceptedAt: true,
        privacyAcceptedAt: true,
        termsVersion: true,
        privacyVersion: true,
      },
    });
  }

  async findByRole(role: string) {
    return prisma.user.findMany({ 
      where: { role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true
      }
    });
  }

  async create(data: Prisma.UserCreateInput) {
    return prisma.user.create({ data });
  }

  async recordLegalAcceptance(id: number, version: string) {
    const acceptedAt = new Date();
    return prisma.user.update({
      where: { id },
      data: {
        termsAcceptedAt: acceptedAt,
        privacyAcceptedAt: acceptedAt,
        termsVersion: version,
        privacyVersion: version,
      },
    });
  }

  async withTransaction<T>(operation: (transaction: Prisma.TransactionClient) => Promise<T>) {
    return prisma.$transaction(operation, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
  }

  async findByIdInTransaction(id: number, transaction: Prisma.TransactionClient) {
    return transaction.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });
  }

  async countByRoleInTransaction(role: string, transaction: Prisma.TransactionClient) {
    return transaction.user.count({ where: { role } });
  }

  async anonymizeDenunciasForUser(id: number, transaction: Prisma.TransactionClient) {
    return transaction.denuncia.updateMany({
      where: { userId: id },
      data: {
        userId: null,
        identificacao: false,
        nomeDenunciante: '',
      },
    });
  }

  async deleteInTransaction(id: number, transaction: Prisma.TransactionClient) {
    return transaction.user.delete({ where: { id } });
  }
}
