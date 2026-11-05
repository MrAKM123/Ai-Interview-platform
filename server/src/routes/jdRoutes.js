import express from 'express';
import {
  analyzeJobDescription,
  getMyJobDescriptions,
  getJdById,
  deleteJd,
} from '../controllers/jdController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/analyze', analyzeJobDescription);
router.get('/', getMyJobDescriptions);
router.get('/:id', getJdById);
router.delete('/:id', deleteJd);

export default router;
