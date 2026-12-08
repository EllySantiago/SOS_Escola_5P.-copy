import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { resetRateLimit, loginRateLimitOptions } from '../middlewares/rateLimit.middleware';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/env';
import { revokeToken } from '../lib/redis';

export class AuthController {
  private authService = new AuthService();

  async login(req: Request, res: Response) {
    try {
      const { email, password, acceptedTerms, acceptedPrivacy } = req.body;
      const { user, token } = await this.authService.login(
        email,
        password,
        acceptedTerms,
        acceptedPrivacy,
      );
      await resetRateLimit(loginRateLimitOptions, req);
      
      
      
      res.cookie('authToken', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 24 * 60 * 60 * 1000,
      });

      res.cookie('sessionActive', '1', {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 24 * 60 * 60 * 1000,
      });

      res.cookie('userRole', user.role, {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 24 * 60 * 60 * 1000,
      });

      const isWeb = req.get('X-Client-Platform')?.toLowerCase() === 'web';
      res.json(isWeb ? { user } : { user, token });
    } catch (error: any) {
      if (error.code === 'LEGAL_CONSENT_REQUIRED') {
        return res.status(400).json({ success: false, error: error.message });
      }
      res.status(401).json({ success: false, error: error.message });
    }
  }

  async logout(req: Request, res: Response) {
    const token = req.cookies?.authToken
      || (req as any).headers?.authorization?.split(' ')[1];
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        if (typeof decoded === 'object' && decoded.jti) {
          await revokeToken(decoded.jti);
        }
      } catch {
        // Logout não expõe detalhes de validação do token.
      }
    }
    const cookieAttributes = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: (process.env.NODE_ENV === 'production' ? 'none' : 'lax') as 'none' | 'lax',
    };

    res.clearCookie('authToken', {
      ...cookieAttributes,
    });
    res.clearCookie('sessionActive', {
      secure: cookieAttributes.secure,
      sameSite: cookieAttributes.sameSite,
    });
    res.clearCookie('userRole', {
      secure: cookieAttributes.secure,
      sameSite: cookieAttributes.sameSite,
    });
    res.json({ success: true });
  }
}
