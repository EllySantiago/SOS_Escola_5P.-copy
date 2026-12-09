import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/authorize.middleware';
import { createRateLimiter } from '../middlewares/rateLimit.middleware';

const router = Router();
const userController = new UserController();
const publicUserRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  blockMs: 5 * 60 * 1000,
  keyPrefix: 'public-user',
});

router.post('/', publicUserRateLimit, userController.create.bind(userController));
router.post('/gestores', authenticate, authorize('GESTOR'), userController.createGestor.bind(userController));
router.get('/', authenticate, authorize('GESTOR'), userController.getAll.bind(userController));
router.get('/me', authenticate, userController.getMe.bind(userController));
router.delete('/me', authenticate, userController.deleteMe.bind(userController));
router.delete('/:id', authenticate, authorize('GESTOR'), userController.delete.bind(userController));

export default router;
