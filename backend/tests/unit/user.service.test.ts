import bcrypt from 'bcryptjs';

jest.mock('../../src/lib/prisma', () => ({ prisma: {} }));
jest.mock('../../src/lib/redis', () => ({
  redisKeys: jest.fn().mockResolvedValue([]),
  redisDel: jest.fn().mockResolvedValue(undefined),
}));

import { UserRepository } from '../../src/repositories/user.repository';
import { UserService } from '../../src/services/user.service';
import { AuditService } from '../../src/services/audit.service';
import { Prisma } from '@prisma/client';

const criar = jest.spyOn(UserRepository.prototype, 'create');

describe('UserService.createUser: cadastro público', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    criar.mockImplementation(async (dados) => ({ id: 10, ...dados }) as any);
  });

  const consentimento = { acceptedTerms: true, acceptedPrivacy: true };

  it('UN-USUARIO-01: senha com 5 caracteres é recusada e nada é gravado', async () => {
    await expect(
      new UserService().createUser({ email: 'a@sos.com', name: 'A', password: '12345', ...consentimento }),
    ).rejects.toThrow('A senha deve ter no mínimo 6 caracteres.');
    expect(criar).not.toHaveBeenCalled();
  });

  it('UN-USUARIO-02: cadastro sem senha é recusado', async () => {
    await expect(new UserService().createUser({ email: 'a@sos.com', name: 'A', ...consentimento })).rejects.toThrow(
      'A senha deve ter no mínimo 6 caracteres.',
    );
    expect(criar).not.toHaveBeenCalled();
  });

  it('UN-USUARIO-03: senha com exatamente 6 caracteres é aceita (valor-limite)', async () => {
    await new UserService().createUser({ email: 'a@sos.com', name: 'A', password: '123456', ...consentimento });

    expect(criar).toHaveBeenCalledTimes(1);
  });

  it('UN-USUARIO-04: role GESTOR pedida no cadastro público vira DENUNCIANTE', async () => {
    await new UserService().createUser({
      email: 'quer.ser.gestor@sos.com',
      name: 'B',
      password: 'senha123',
      role: 'GESTOR',
      ...consentimento,
    });

    expect(criar).toHaveBeenCalledWith(expect.objectContaining({ role: 'DENUNCIANTE' }));
  });

  it('UN-USUARIO-05: a senha é gravada como hash bcrypt, nunca em texto puro', async () => {
    await new UserService().createUser({ email: 'c@sos.com', name: 'C', password: 'senha123', ...consentimento });

    const gravada = criar.mock.calls[0][0].password;
    expect(gravada).not.toBe('senha123');
    expect(bcrypt.compareSync('senha123', gravada)).toBe(true);
  });

  it('recusa cadastro sem aceite explícito dos dois documentos', async () => {
    await expect(new UserService().createUser({
      email: 'sem-consentimento@sos.com',
      name: 'Sem Consentimento',
      password: 'senha123',
      acceptedTerms: true,
      acceptedPrivacy: false,
    })).rejects.toThrow('É necessário aceitar os Termos de Uso e a Política de Privacidade.');
    expect(criar).not.toHaveBeenCalled();
  });
});

describe('UserService.createGestor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    criar.mockImplementation(async (dados) => ({ id: 11, ...dados }) as any);
  });

  it('cria gestor válido com role GESTOR', async () => {
    await new UserService().createGestor({
      name: 'Gestora Municipal',
      email: 'gestora@sos.com',
      password: 'senha123',
    });

    expect(criar).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Gestora Municipal',
      email: 'gestora@sos.com',
      role: 'GESTOR',
    }));
  });

  it('recusa nome de gestor com menos de 2 caracteres', async () => {
    await expect(new UserService().createGestor({
      name: ' A ',
      email: 'gestora@sos.com',
      password: 'senha123',
    })).rejects.toThrow('O nome deve ter no mínimo 2 caracteres.');
    expect(criar).not.toHaveBeenCalled();
  });
});

describe('UserService.deleteOwnAccount', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('impede a exclusão do último gestor antes de alterar os dados da conta', async () => {
    const transaction = {} as Prisma.TransactionClient;
    jest.spyOn(UserRepository.prototype, 'withTransaction')
      .mockImplementation(async (operation) => operation(transaction));
    jest.spyOn(UserRepository.prototype, 'findByIdInTransaction')
      .mockResolvedValue({ id: 21, role: 'GESTOR' } as any);
    jest.spyOn(UserRepository.prototype, 'countByRoleInTransaction').mockResolvedValue(1);
    const anonymize = jest.spyOn(UserRepository.prototype, 'anonymizeDenunciasForUser');
    const remove = jest.spyOn(UserRepository.prototype, 'deleteInTransaction');

    await expect(
      new UserService().deleteOwnAccount({ id: 21, role: 'GESTOR' }),
    ).rejects.toMatchObject({ code: 'LAST_GESTOR' });

    expect(anonymize).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it('anonimiza denúncias vinculadas e audita a exclusão na mesma transação', async () => {
    const transaction = {} as Prisma.TransactionClient;
    jest.spyOn(UserRepository.prototype, 'withTransaction')
      .mockImplementation(async (operation) => operation(transaction));
    jest.spyOn(UserRepository.prototype, 'findByIdInTransaction')
      .mockResolvedValue({ id: 22, role: 'DENUNCIANTE' } as any);
    const anonymize = jest.spyOn(UserRepository.prototype, 'anonymizeDenunciasForUser')
      .mockResolvedValue({ count: 2 });
    const remove = jest.spyOn(UserRepository.prototype, 'deleteInTransaction')
      .mockResolvedValue({ id: 22 } as any);
    const record = jest.spyOn(AuditService.prototype, 'record').mockResolvedValue();

    await new UserService().deleteOwnAccount({ id: 22, role: 'DENUNCIANTE' });

    expect(anonymize).toHaveBeenCalledWith(22, transaction);
    expect(record).toHaveBeenCalledWith(expect.objectContaining({
      action: 'DELETE_USER_SELF',
      actorId: 22,
      actorRole: 'DENUNCIANTE',
    }), transaction);
    expect(remove).toHaveBeenCalledWith(22, transaction);
  });

  it('aplica a proteção do último gestor também na exclusão administrativa', async () => {
    const transaction = {} as Prisma.TransactionClient;
    jest.spyOn(UserRepository.prototype, 'withTransaction')
      .mockImplementation(async (operation) => operation(transaction));
    jest.spyOn(UserRepository.prototype, 'findByIdInTransaction')
      .mockResolvedValue({ id: 24, role: 'GESTOR' } as any);
    jest.spyOn(UserRepository.prototype, 'countByRoleInTransaction').mockResolvedValue(1);

    await expect(
      new UserService().deleteUser(24, { id: 25, role: 'GESTOR' }),
    ).rejects.toMatchObject({ code: 'LAST_GESTOR' });
  });
});
