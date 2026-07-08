import express from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireMember, requireAdmin } from '../middlewares/groupRole.middleware.js';
import { listRecurring, createRecurring, deleteRecurring, runRecurring } from '../controllers/recurring.controller.js';

const router = express.Router({ mergeParams: true });
router.use(authenticate);

router.get('/', requireMember, listRecurring);
router.post('/', requireAdmin, createRecurring);
router.delete('/:recurringId', requireAdmin, deleteRecurring);
router.post('/:recurringId/run', requireMember, runRecurring);

export default router;
