import { NextFunction, Request, Response } from 'express';
import { redisGet, redisSet } from '../lib/redis';

type RateLimitState = {
  count: number;
  resetAt: number;
  blockUntil?: number;
  blockCount: number;
};

type RateLimitOptions = {
  windowMs: number;
  max: number;
  blockMs?: number;
  progressive?: boolean;
  keyPrefix: string;
  keyGenerator?: (req: Request) => string;
};

export const loginRateLimitOptions: RateLimitOptions = {
  windowMs: 15 * 60 * 1000,
  max: 5,
  blockMs: 5 * 60 * 1000,
  progressive: true,
  keyPrefix: 'login',
  keyGenerator: (req: Request) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const email = typeof req.body?.email === 'string'
      ? req.body.email.trim().toLowerCase().replace(/\s+/g, '')
      : 'unknown';
    return `${ip}:${email}`;
  },
};

const memoryStore = new Map<string, RateLimitState>();

const fallbackKey = (keyPrefix: string, req: Request) =>
  `${keyPrefix}:${req.ip || req.socket?.remoteAddress || 'unknown'}`;

async function readState(key: string): Promise<RateLimitState | null> {
  try {
    const cached = await redisGet(key);
    if (cached) {
      const parsed = JSON.parse(cached) as RateLimitState;
      if (
        Number.isInteger(parsed.count)
        && Number.isInteger(parsed.resetAt)
        && Number.isInteger(parsed.blockCount)
      ) {
        memoryStore.set(key, parsed);
        return parsed;
      }
    }
  } catch {
    // Redis indisponível: armazenamento em memória continua ativo.
  }
  return memoryStore.get(key) || null;
}

async function writeState(key: string, state: RateLimitState, ttlSeconds: number) {
  memoryStore.set(key, state);
  try {
    await redisSet(key, JSON.stringify(state), ttlSeconds);
  } catch {
    // Redis indisponível: o estado em memória já foi preservado.
  }
}

export function createRateLimiter(options: RateLimitOptions) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const identity = options.keyGenerator
      ? options.keyGenerator(req)
      : fallbackKey(options.keyPrefix, req);
    const key = `ratelimit:v1:${options.keyPrefix}:${identity}`;
    const now = Date.now();
    let state = await readState(key);

    if (!state || state.resetAt <= now) {
      state = { count: 0, resetAt: now + options.windowMs, blockCount: 0 };
    }

    if (state.blockUntil && state.blockUntil > now) {
      const retryAfter = Math.max(1, Math.ceil((state.blockUntil - now) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({
        success: false,
        error: 'Muitas tentativas. Tente novamente mais tarde.',
      });
    }

    state.count += 1;

    if (state.count >= options.max) {
      if (options.progressive && options.blockMs) {
        state.blockCount += 1;
        const blockMs = options.blockMs * (2 ** Math.min(state.blockCount - 1, 4));
        state.blockUntil = now + blockMs;
        state.resetAt = now + options.windowMs;
        await writeState(key, state, Math.ceil(options.windowMs / 1000));

        const retryAfter = Math.max(1, Math.ceil(blockMs / 1000));
        res.setHeader('Retry-After', String(retryAfter));
        return res.status(429).json({
          success: false,
          error: 'Muitas tentativas. Tente novamente mais tarde.',
        });
      }

      state.blockUntil = now + (options.blockMs || options.windowMs);
      await writeState(key, state, Math.ceil(options.windowMs / 1000));
      const retryAfter = Math.max(1, Math.ceil(((options.blockMs || options.windowMs)) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({
        success: false,
        error: 'Muitas tentativas. Tente novamente mais tarde.',
      });
    }

    await writeState(key, state, Math.ceil(options.windowMs / 1000));
    return next();
  };
}

export async function resetRateLimit(options: RateLimitOptions, req: Request) {
  const identity = options.keyGenerator
    ? options.keyGenerator(req)
    : fallbackKey(options.keyPrefix, req);
  const key = `ratelimit:v1:${options.keyPrefix}:${identity}`;
  memoryStore.delete(key);
  try {
    await redisSet(key, JSON.stringify({
      count: 0,
      resetAt: Date.now() + options.windowMs,
      blockCount: 0,
    }), Math.ceil(options.windowMs / 1000));
  } catch {
    // Redis indisponível: o contador já foi removido do fallback em memória.
  }
}

export function clearRateLimitMemoryForTests() {
  memoryStore.clear();
}
