import { UserController } from '../../src/controllers/user.controller';
import { UserService } from '../../src/services/user.service';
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
