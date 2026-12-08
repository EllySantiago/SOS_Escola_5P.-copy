import { NextFunction, Request, Response } from 'express';

const MUTABLE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const protectCookieSession = (req: Request, res: Response, next: NextFunction) => {
  if (!MUTABLE_METHODS.has(req.method.toUpperCase()) || !req.cookies?.authToken) {
    return next();
  }

  if (req.headers.authorization?.startsWith('Bearer ')) {
    return next();
  }

  if (req.get('X-CSRF-Protection') !== '1') {
    return res.status(403).json({
      success: false,
      error: 'CSRF validation failed',
    });
  }

  return next();
};
