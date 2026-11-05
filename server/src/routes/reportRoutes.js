import express from 'express';
import {
  getInterviewReport,
  getCandidateReports,
  triggerSessionEvaluation,
} from '../controllers/reportController.js';

const router = express.Router();

// GET /api/interviews/:sessionId/report
router.get('/interviews/:sessionId/report', getInterviewReport);

// POST /api/interviews/:sessionId/evaluate
router.post('/interviews/:sessionId/evaluate', triggerSessionEvaluation);

// GET /api/candidates/:candidateId/report
router.get('/candidates/:candidateId/report', getCandidateReports);

export default router;
