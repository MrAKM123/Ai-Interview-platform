import express from 'express';
import {
  configureAndCreateInterview,
  getMyInterviews,
  getInterviewById,
  getSessionByToken,
} from '../controllers/interviewConfigController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/configure', configureAndCreateInterview);
router.get('/configured', getMyInterviews);
router.get('/configured/:id', getInterviewById);
router.get('/session/:sessionToken', getSessionByToken);

export default router;
