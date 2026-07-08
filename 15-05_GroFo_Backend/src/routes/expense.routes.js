import express from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireMember } from '../middlewares/groupRole.middleware.js';
import {
    addExpense, listExpenses, getExpenseDetail,
    updateExpense, deleteExpense, getBalances, markSplitPaid,
    getMyBalances, getBalanceDetail, getGroupActivity,
    getSettleUp, approveExpense,
} from '../controllers/expense.controller.js';

const router = express.Router();

router.use(authenticate);

// Cross-group balance summary for the logged-in user
router.get('/my-balances', getMyBalances);

// Group-level expense routes
router.get('/group/:groupId', requireMember, listExpenses);
router.get('/group/:groupId/balances', requireMember, getBalances);
router.get('/group/:groupId/balance-detail', requireMember, getBalanceDetail);
router.get('/group/:groupId/activity', requireMember, getGroupActivity);
router.get('/group/:groupId/settle-up', requireMember, getSettleUp);

// Individual expense routes
router.post('/', addExpense);
router.get('/:expenseId', getExpenseDetail);
router.patch('/:expenseId', updateExpense);
router.delete('/:expenseId', deleteExpense);
router.patch('/:expenseId/splits/:userId/mark-paid', markSplitPaid);
router.patch('/:expenseId/approve', approveExpense);

export default router;
