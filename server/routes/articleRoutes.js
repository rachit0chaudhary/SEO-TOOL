import { Router } from 'express';

import { authMiddleware } from '../middleware/authMiddleware.js';
import { customGenerate, detect, edit, generate, getOne, humanise, list, remove } from '../controllers/articleController.js';

const router = Router();

router.use(authMiddleware);

router.post('/generate', generate);
router.post('/custom-generate', customGenerate);
router.post('/:id/humanise', humanise);
router.post('/:id/detect', detect);
router.get('/', list);
router.get('/:id', getOne);
router.put('/:id/edit', edit);
router.delete('/:id', remove);

export default router;

