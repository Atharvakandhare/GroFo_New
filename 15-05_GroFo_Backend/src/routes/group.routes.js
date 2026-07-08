import express from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireAdmin, requireOwner, requireMember } from '../middlewares/groupRole.middleware.js';
import {
    createGroup, getMyGroups, getGroupDetails,
    updateGroup, deleteGroup,
    addMember, removeMember, promoteToAdmin, demoteAdmin,
    leaveGroup, joinByInviteCode, transferOwnership,
    setBudget, getGroupSpending,
} from '../controllers/group.controller.js';
import { setRule, getRules, updateRule, deleteRule } from '../controllers/groupRules.controller.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Group CRUD
router.post('/', createGroup);
router.get('/my', getMyGroups);
router.post('/join', joinByInviteCode);
router.get('/:groupId', requireMember, getGroupDetails);
router.patch('/:groupId', requireAdmin, updateGroup);
router.delete('/:groupId', requireOwner, deleteGroup);

// Member management (admin only)
router.post('/:groupId/members', requireAdmin, addMember);
router.delete('/:groupId/members/:userId', requireAdmin, removeMember);
router.patch('/:groupId/members/:userId/promote', requireOwner, promoteToAdmin);
router.patch('/:groupId/members/:userId/demote', requireOwner, demoteAdmin);

// Leave / Transfer ownership
router.post('/:groupId/leave', requireMember, leaveGroup);
router.patch('/:groupId/transfer-ownership', requireOwner, transferOwnership);

// Group rules (admin only)
router.post('/:groupId/rules', requireAdmin, setRule);
router.get('/:groupId/rules', requireMember, getRules);
router.patch('/:groupId/rules/:ruleId', requireAdmin, updateRule);
router.delete('/:groupId/rules/:ruleId', requireAdmin, deleteRule);

// Budget
router.patch('/:groupId/budget', requireAdmin, setBudget);
router.get('/:groupId/spending', requireMember, getGroupSpending);

export default router;
