import { AuthController } from '../../src/controllers/auth.controller';
import { AuthService } from '../../src/services/auth.service';

describe('AuthController SEC-01', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('omite o token no JSON e cria cookies de sessão para cliente web', async () => {
    const login = jest.spyOn(AuthService.prototype, 'login').mockResolvedValue({
      user: { id: 1, email: 'denunciante@sos.com', name: 'Denunciante', role: 'DENUNCIANTE' },
      token: 'jwt-token',
    } as any);
    const res = {
      cookie: jest.fn(),
      json: jest.fn(),
      status: jest.fn().mockReturnThis(),
    };
    const req = {
      body: { email: 'denunciante@sos.com', password: 'senha123' },
      get: jest.fn().mockReturnValue('web'),
    };

    await new AuthController().login(req as any, res as any);

    expect(login).toHaveBeenCalled();
    expect(res.cookie).toHaveBeenCalledWith(
      'authToken',
      'jwt-token',
      expect.objectContaining({ httpOnly: true, maxAge: 24 * 60 * 60 * 1000 }),
    );
    expect(res.cookie).toHaveBeenCalledWith(
      'sessionActive',
      '1',
      expect.objectContaining({ httpOnly: false }),
    );
    expect(res.json).toHaveBeenCalledWith({
      user: expect.objectContaining({ role: 'DENUNCIANTE' }),
    });
  });

  it('preserva token no JSON para cliente mobile', async () => {
    jest.spyOn(AuthService.prototype, 'login').mockResolvedValue({
      user: { id: 2, email: 'gestor@sos.com', name: 'Gestor', role: 'GESTOR' },
      token: 'jwt-mobile',
    } as any);
    const res = {
      cookie: jest.fn(),
      json: jest.fn(),
      status: jest.fn().mockReturnThis(),
    };
    const req = {
      body: { email: 'gestor@sos.com', password: 'senha123' },
      get: jest.fn().mockReturnValue('native'),
    };

    await new AuthController().login(req as any, res as any);

    expect(res.json).toHaveBeenCalledWith({
      user: expect.objectContaining({ role: 'GESTOR' }),
      token: 'jwt-mobile',
    });
  });

  it('logout limpa authToken, sessionActive e userRole', () => {
    const res = {
      clearCookie: jest.fn(),
      json: jest.fn(),
    };

    new AuthController().logout({} as any, res as any);

    expect(res.clearCookie).toHaveBeenCalledWith(
      'authToken',
      expect.objectContaining({ httpOnly: true }),
    );
    expect(res.clearCookie).toHaveBeenCalledWith(
      'sessionActive',
      expect.any(Object),
    );
    expect(res.clearCookie).toHaveBeenCalledWith(
      'userRole',
      expect.any(Object),
    );
  });
});
