import express from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireMember } from '../middlewares/groupRole.middleware.js';
import { getComments, addComment, deleteComment } from '../controllers/comment.controller.js';

const router = express.Router();
router.use(authenticate);

// Comments on an expense (group membership verified via expense's groupId in controller)
router.get('/:expenseId/comments', getComments);
router.post('/:expenseId/comments', addComment);
router.delete('/comments/:commentId', deleteComment);

export default router;
