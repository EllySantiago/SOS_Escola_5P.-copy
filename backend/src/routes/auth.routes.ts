import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { createRateLimiter, loginRateLimitOptions } from '../middlewares/rateLimit.middleware';

const router = Router();
const authController = new AuthController();
const loginRateLimit = createRateLimiter(loginRateLimitOptions);

router.post('/login', loginRateLimit, authController.login.bind(authController));
router.post('/logout', authController.logout.bind(authController));

export default router;
