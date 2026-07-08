import express from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireAdmin } from '../middlewares/groupRole.middleware.js';
import {
    sendInvite, getGroupInvites, getMyInvites,
    acceptInvite, declineInvite, cancelInvite,
} from '../controllers/invite.controller.js';

const router = express.Router();

router.use(authenticate);

router.post('/', sendInvite);          // admin sends invite
router.get('/my', getMyInvites);        // logged-in user's pending invites
router.get('/group/:groupId', getGroupInvites);     // admin view of group's invites
router.post('/:inviteId/accept', acceptInvite);
router.post('/:inviteId/decline', declineInvite);
router.delete('/:inviteId', cancelInvite);

export default router;
