import { Request, Response, NextFunction } from 'express';
import { JWT_SECRET } from '../config/env';
import jwt from 'jsonwebtoken';
import { isTokenRevoked } from '../lib/redis';

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  
  const token = req.cookies?.authToken || req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (typeof decoded === 'object' && decoded.jti) {
      if (await isTokenRevoked(decoded.jti)) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }
    }
    (req as any).user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
};
