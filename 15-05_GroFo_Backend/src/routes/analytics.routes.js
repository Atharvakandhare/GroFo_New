import express from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import {
    getSummary,
    getMonthlyTrend,
    getCategoryBreakdown,
    getMemberContribution,
    getGroupComparison,
    getSettlementEfficiency,
    getSpendingHeatmap,
} from '../controllers/analytics.controller.js';

const router = express.Router();

router.use(authenticate);

router.get('/summary', getSummary);
router.get('/monthly-trend', getMonthlyTrend);
router.get('/category-breakdown', getCategoryBreakdown);
router.get('/member-contribution', getMemberContribution);
router.get('/group-comparison', getGroupComparison);
router.get('/settlement-efficiency', getSettlementEfficiency);
router.get('/spending-heatmap', getSpendingHeatmap);

export default router;
