import express from 'express';
import {
  uploadAndAnalyzeResume,
  getMyResumes,
  getResumeById,
  deleteResume,
} from '../controllers/resumeController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadResume } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// All resume routes are protected by JWT authentication
router.use(protect);

router.post('/upload', uploadResume.single('file'), uploadAndAnalyzeResume);
router.get('/', getMyResumes);
router.get('/:id', getResumeById);
router.delete('/:id', deleteResume);

export default router;
