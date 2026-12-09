import { UserRepository } from '../repositories/user.repository';
import { LEGAL_DOCUMENT_VERSION } from '../constants/legal';
import type { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { AuditService } from './audit.service';
import { redisDel, redisKeys } from '../lib/redis';

type UserActor = { id: number; role: 'DENUNCIANTE' | 'GESTOR' };

export class UserService {
  private userRepository = new UserRepository();
  private auditService = new AuditService();

  private validationError(message: string) {
    return Object.assign(new Error(message), { code: 'VALIDATION_ERROR' });
  }

  async createUser(data: any) {
    if (data.acceptedTerms !== true || data.acceptedPrivacy !== true) {
      const error = new Error('É necessário aceitar os Termos de Uso e a Política de Privacidade.');
      Object.assign(error, { code: 'LEGAL_CONSENT_REQUIRED' });
      throw error;
    }

    if (!data.password || data.password.length < 6) {
      throw new Error('A senha deve ter no mínimo 6 caracteres.');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const acceptedAt = new Date();
    return this.userRepository.create({
      email: data.email,
      name: data.name,
      password: hashedPassword,
      role: 'DENUNCIANTE',
      termsAcceptedAt: acceptedAt,
      privacyAcceptedAt: acceptedAt,
      termsVersion: LEGAL_DOCUMENT_VERSION,
      privacyVersion: LEGAL_DOCUMENT_VERSION,
    });
  }

  async createGestor(data: any, actor?: { id: number; role: 'DENUNCIANTE' | 'GESTOR' }) {
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
    const password = typeof data.password === 'string' ? data.password : '';

    if (name.length < 2) {
      throw this.validationError('O nome deve ter no mínimo 2 caracteres.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw this.validationError('Informe um e-mail válido.');
    }
    if (password.length < 6) {
      throw this.validationError('A senha deve ter no mínimo 6 caracteres.');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const gestor = await this.userRepository.create({
      name,
      email,
      password: hashedPassword,
      role: 'GESTOR',
    });
    if (actor?.role === 'GESTOR') {
      await this.auditService.record({
        entity: 'User',
        entityId: gestor.id,
        action: 'CREATE_GESTOR',
        actorId: actor.id,
        actorRole: 'GESTOR',
        newValue: 'GESTOR',
      });
    }
    return gestor;
  }

  async getUsersByRole(role: string) {
    return this.userRepository.findByRole(role);
  }

  async getProfile(id: number) {
    return this.userRepository.findProfileById(id);
  }

  async deleteOwnAccount(actor: UserActor) {
    await this.retrySerializationConflicts(() =>
      this.userRepository.withTransaction(async (transaction) => {
        const user = await this.userRepository.findByIdInTransaction(actor.id, transaction);
        if (!user) {
          throw Object.assign(new Error('Usuário não encontrado.'), { code: 'P2025' });
        }

        await this.ensureGestorWillRemain(user.role, transaction);
        await this.userRepository.anonymizeDenunciasForUser(user.id, transaction);
        await this.auditService.record({
          entity: 'User',
          entityId: user.id,
          action: 'DELETE_USER_SELF',
          actorId: actor.id,
          actorRole: actor.role,
          previousValue: user.role,
          newValue: 'ANONYMIZED',
        }, transaction);
        await this.userRepository.deleteInTransaction(user.id, transaction);
      }),
    );
    await this.clearDenunciaCache();
  }

  async deleteUser(id: number, actor?: UserActor) {
    if (actor?.id === id) {
      throw Object.assign(
        new Error('Use a opção de exclusão do próprio perfil para remover sua conta.'),
        { code: 'SELF_DELETE_ROUTE' },
      );
    }

    await this.retrySerializationConflicts(() =>
      this.userRepository.withTransaction(async (transaction) => {
        const user = await this.userRepository.findByIdInTransaction(id, transaction);
        if (!user) {
          throw Object.assign(new Error('Usuário não encontrado.'), { code: 'P2025' });
        }

        await this.ensureGestorWillRemain(user.role, transaction);
        await this.userRepository.anonymizeDenunciasForUser(id, transaction);
        await this.userRepository.deleteInTransaction(id, transaction);
        if (actor?.role === 'GESTOR') {
          await this.auditService.record({
            entity: 'User',
            entityId: id,
            action: 'DELETE_USER',
            actorId: actor.id,
            actorRole: 'GESTOR',
          }, transaction);
        }
      }),
    );
    await this.clearDenunciaCache();
  }

  private async ensureGestorWillRemain(
    targetRole: string,
    transaction: Prisma.TransactionClient,
  ) {
    if (
      targetRole === 'GESTOR'
      && await this.userRepository.countByRoleInTransaction('GESTOR', transaction) <= 1
    ) {
      throw Object.assign(
        new Error('Não é possível excluir o último gestor. Deve haver ao menos um gestor ativo no sistema.'),
        { code: 'LAST_GESTOR' },
      );
    }
  }

  private async retrySerializationConflicts<T>(
    operation: () => Promise<T>,
    attempts = 3,
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      const code = error instanceof Error ? (error as Error & { code?: string }).code : undefined;
      if (code === 'P2034' && attempts > 1) {
        return this.retrySerializationConflicts(operation, attempts - 1);
      }
      throw error;
    }
  }

  private async clearDenunciaCache() {
    const keys = await redisKeys('denuncias:*');
    await redisDel(...keys);
  }
}
