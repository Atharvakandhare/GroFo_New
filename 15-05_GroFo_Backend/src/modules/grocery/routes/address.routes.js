import express from 'express';
import {
  addAddress,
  getAddresses,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from '../controllers/address.controller.js';
import { authenticate } from '../../../shared/middlewares/auth.middleware.js';

const router = express.Router();

// All address routes require authentication
router.use(authenticate);

router.get('/',              getAddresses);
router.post('/',             addAddress);
router.patch('/:id',         updateAddress);
router.delete('/:id',        deleteAddress);
router.patch('/:id/default', setDefaultAddress);

export default router;
