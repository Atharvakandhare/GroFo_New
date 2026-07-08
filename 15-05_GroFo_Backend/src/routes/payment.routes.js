import express from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireMember } from '../middlewares/groupRole.middleware.js';
import {
    recordPayment, listPayments,
    updatePaymentStatus, getMemberSummary,
    getBalanceWithUser, sendReminder,
} from '../controllers/payment.controller.js';

const router = express.Router();

router.use(authenticate);

router.post('/', recordPayment);
router.post('/remind', sendReminder);
router.get('/balance-with/:otherUserId', getBalanceWithUser);
router.get('/group/:groupId', requireMember, listPayments);
router.get('/group/:groupId/summary', requireMember, getMemberSummary);
router.patch('/:paymentId/status', updatePaymentStatus);

export default router;
