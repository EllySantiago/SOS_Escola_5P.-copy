import { protectCookieSession } from '../../src/middlewares/csrf.middleware';
import { comoReq, comoRes, criarRes } from './helpers/http';

describe('protectCookieSession', () => {
  it('bloqueia mutação autenticada por cookie sem header CSRF', () => {
    const res = criarRes();
    const next = jest.fn();
    const req = comoReq({
      method: 'POST',
      cookies: { authToken: 'cookie-token' },
      headers: {},
      get: jest.fn(),
    });

    protectCookieSession(req, comoRes(res), next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('permite mutação autenticada por cookie com header CSRF', () => {
    const res = criarRes();
    const next = jest.fn();
    const req = comoReq({
      method: 'PATCH',
      cookies: { authToken: 'cookie-token' },
      headers: {},
      get: jest.fn().mockReturnValue('1'),
    });

    protectCookieSession(req, comoRes(res), next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it('não bloqueia chamadas mobile autenticadas por Bearer', () => {
    const res = criarRes();
    const next = jest.fn();
    const req = comoReq({
      method: 'POST',
      cookies: {},
      headers: { authorization: 'Bearer mobile-token' },
      get: jest.fn(),
    });

    protectCookieSession(req, comoRes(res), next);

    expect(next).toHaveBeenCalledTimes(1);
  });
});
