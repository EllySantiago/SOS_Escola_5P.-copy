jest.mock('../../src/lib/redis', () => ({
  revokeToken: jest.fn().mockResolvedValue(undefined),
  redisKeys: jest.fn().mockResolvedValue([]),
  redisDel: jest.fn().mockResolvedValue(undefined),
}));

import { UserController } from '../../src/controllers/user.controller';
import { UserService } from '../../src/services/user.service';
import { revokeToken } from '../../src/lib/redis';
import { comoReq, comoRes, criarRes } from './helpers/http';

describe('UserController AUTH-GESTOR-01', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('retorna 409 quando P2002 ocorre em createGestor', async () => {
    jest.spyOn(UserService.prototype, 'createGestor').mockRejectedValue(
      Object.assign(new Error('duplicate'), { code: 'P2002' }),
    );
    const res = criarRes();

    await new UserController().createGestor(
      comoReq({ body: { name: 'Gestor', email: 'gestor@sos.com', password: 'senha123' } }),
      comoRes(res),
    );

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      error: 'Este email já está cadastrado.',
    });
  });

  describe('UserController.deleteMe', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('clears the session cookies after successful self-deletion', async () => {
      const deleteOwnAccount = jest.spyOn(UserService.prototype, 'deleteOwnAccount').mockResolvedValue();
      const res = criarRes();

      await new UserController().deleteMe(
        comoReq({ user: { id: 7, role: 'DENUNCIANTE', jti: 'session-jti' } }),
        comoRes(res),
      );

      expect(deleteOwnAccount).toHaveBeenCalledWith({ id: 7, role: 'DENUNCIANTE', jti: 'session-jti' });
      expect(revokeToken).toHaveBeenCalledWith('session-jti');
      expect(res.clearCookie).toHaveBeenCalledWith('authToken', expect.objectContaining({ httpOnly: true }));
      expect(res.clearCookie).toHaveBeenCalledWith('sessionActive', expect.any(Object));
      expect(res.clearCookie).toHaveBeenCalledWith('userRole', expect.any(Object));
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
    });

    it('returns a clear 400 error when the only gestor attempts self-deletion', async () => {
      jest.spyOn(UserService.prototype, 'deleteOwnAccount').mockRejectedValue(
        Object.assign(
          new Error('Não é possível excluir o último gestor. Deve haver ao menos um gestor ativo no sistema.'),
          { code: 'LAST_GESTOR' },
        ),
      );
      const res = criarRes();

      await new UserController().deleteMe(
        comoReq({ user: { id: 8, role: 'GESTOR', jti: 'gestor-jti' } }),
        comoRes(res),
      );

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        error: expect.stringContaining('ao menos um gestor'),
      }));
      expect(res.clearCookie).not.toHaveBeenCalled();
    });
  });

  it('rejeita filtro de role inválido', async () => {
    const res = criarRes();

    await new UserController().getAll(
      comoReq({ query: { role: 'ADMIN' } }),
      comoRes(res),
    );

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('aceita somente DENUNCIANTE ou GESTOR no filtro', async () => {
    const listar = jest.spyOn(UserService.prototype, 'getUsersByRole').mockResolvedValue([] as any);
    const res = criarRes();

    await new UserController().getAll(
      comoReq({ query: { role: 'GESTOR' } }),
      comoRes(res),
    );

    expect(listar).toHaveBeenCalledWith('GESTOR');
  });

  it('valida id positivo inteiro na exclusão', async () => {
    const res = criarRes();

    await new UserController().delete(
      comoReq({ params: { id: '-1' } }),
      comoRes(res),
    );

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('converte P2025 em usuário não encontrado', async () => {
    jest.spyOn(UserService.prototype, 'deleteUser').mockRejectedValue(
      Object.assign(new Error('missing'), { code: 'P2025' }),
    );
    const res = criarRes();

    await new UserController().delete(
      comoReq({ params: { id: '42' } }),
      comoRes(res),
    );

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      error: 'Usuário não encontrado.',
    });
  });
});
