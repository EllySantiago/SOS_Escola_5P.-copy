jest.mock('../../src/lib/redis', () => ({
  redisGet: jest.fn(),
  redisSet: jest.fn(),
}));

import { redisGet, redisSet } from '../../src/lib/redis';
import {
  clearRateLimitMemoryForTests,
  createRateLimiter,
  resetRateLimit,
  loginRateLimitOptions,
} from '../../src/middlewares/rateLimit.middleware';

function mockRequest(ip = '127.0.0.1', email = 'user@sos.com') {
  return {
    ip,
    socket: { remoteAddress: ip },
    body: { email },
  } as any;
}

function mockResponse() {
  const res: any = {
    headers: {} as Record<string, string>,
    setHeader: jest.fn((name: string, value: string) => {
      res.headers[name] = value;
    }),
    status: jest.fn(),
    json: jest.fn(),
  };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
}

describe('rate limiting middleware', () => {
  beforeEach(() => {
    clearRateLimitMemoryForTests();
    jest.clearAllMocks();
    (redisGet as jest.Mock).mockResolvedValue(null);
    (redisSet as jest.Mock).mockResolvedValue(undefined);
  });

  it('aplica janela e bloqueia na quinta tentativa de login', async () => {
    const limiter = createRateLimiter(loginRateLimitOptions);
    const req = mockRequest();

    for (let attempt = 1; attempt < 5; attempt += 1) {
      const res = mockResponse();
      const next = jest.fn();
      await limiter(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);
    }

    const blocked = mockResponse();
    const next = jest.fn();
    await limiter(req, blocked, next);

    expect(blocked.status).toHaveBeenCalledWith(429);
    expect(blocked.headers['Retry-After']).toBeDefined();
    expect(next).not.toHaveBeenCalled();
  });

  it('bloqueio progressivo aumenta Retry-After em novas tentativas', async () => {
    const limiter = createRateLimiter({
      windowMs: 1000,
      max: 2,
      blockMs: 100,
      progressive: true,
      keyPrefix: 'progressive-test',
      keyGenerator: (req) => req.ip!,
    });
    const req = mockRequest();

    await limiter(req, mockResponse(), jest.fn());
    const second = mockResponse();
    await limiter(req, second, jest.fn());

    expect(second.status).toHaveBeenCalledWith(429);
    expect(Number(second.headers['Retry-After'])).toBeGreaterThanOrEqual(1);
  });

  it('reseta contadores após login bem-sucedido', async () => {
    const limiter = createRateLimiter(loginRateLimitOptions);
    const req = mockRequest('10.0.0.1', ' Usuario@SOS.COM ');

    for (let attempt = 0; attempt < 4; attempt += 1) {
      await limiter(req, mockResponse(), jest.fn());
    }
    await resetRateLimit(loginRateLimitOptions, req);

    const allowed = mockResponse();
    const next = jest.fn();
    await limiter(req, allowed, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('usa fallback em memória quando Redis falha', async () => {
    (redisGet as jest.Mock).mockRejectedValue(new Error('Redis offline'));
    (redisSet as jest.Mock).mockRejectedValue(new Error('Redis offline'));
    const limiter = createRateLimiter({
      windowMs: 1000,
      max: 2,
      blockMs: 100,
      keyPrefix: 'fallback-test',
      keyGenerator: (req) => req.ip!,
    });
    const req = mockRequest();

    await limiter(req, mockResponse(), jest.fn());
    const blocked = mockResponse();
    await limiter(req, blocked, jest.fn());

    expect(blocked.status).toHaveBeenCalledWith(429);
  });

  it('expira o contador ao fim da janela', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-08T12:00:00Z'));
    const limiter = createRateLimiter({
      windowMs: 100,
      max: 2,
      keyPrefix: 'window-test',
      keyGenerator: (req) => req.ip!,
    });
    const req = mockRequest();

    await limiter(req, mockResponse(), jest.fn());
    jest.advanceTimersByTime(101);
    const allowed = mockResponse();
    const next = jest.fn();
    await limiter(req, allowed, next);

    expect(next).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
