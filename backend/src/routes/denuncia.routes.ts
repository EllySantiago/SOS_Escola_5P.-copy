import { Router } from 'express';
import { DenunciaController } from '../controllers/denuncia.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/authorize.middleware';
import { createRateLimiter } from '../middlewares/rateLimit.middleware';

const router = Router();
const denunciaController = new DenunciaController();
const denunciaCreateRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  blockMs: 5 * 60 * 1000,
  keyPrefix: 'create-denuncia',
});

router.use(authenticate);

router.get('/auditoria', authorize('GESTOR'), denunciaController.audit.bind(denunciaController));
router.get('/', authorize('GESTOR'), denunciaController.list.bind(denunciaController));
router.get('/minhas', denunciaController.getMinhasDenuncias.bind(denunciaController));
router.get('/:id', denunciaController.getById.bind(denunciaController));
router.post('/', authorize('DENUNCIANTE'), denunciaCreateRateLimit, denunciaController.create.bind(denunciaController));
router.patch('/:id', authorize('GESTOR'), denunciaController.update.bind(denunciaController));
router.delete('/:id', authorize('GESTOR'), denunciaController.delete.bind(denunciaController));

export default router;
