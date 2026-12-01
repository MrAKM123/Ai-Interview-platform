import { Session } from '../models/Session.js';
import { Candidate } from '../models/Candidate.js';
import { evaluationService } from '../services/evaluationService.js';
import { sessionStore } from '../services/sessionStore.js';
import mongoose from 'mongoose';

/**
 * Report Controller
 * Handles report retrieval and scorecard endpoints.
 */

// GET /api/interviews/:sessionId/report
export const getInterviewReport = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    let session = await sessionStore.getSession(sessionId);

    // If session doesn't exist yet, initialize baseline session for demo
    if (!session) {
      session = await sessionStore.saveSession({
        sessionToken: sessionId,
        role: 'Senior Full-Stack Engineer',
        status: 'evaluated',
        transcript: [
          {
            speaker: 'ai',
            text: "Hi there! I'm Ananya, your technical interviewer today for the Senior Full-Stack Engineer role at hireYou. Let's begin by discussing your experience with real-time web applications.",
            timestamp: new Date(Date.now() - 60000),
          },
          {
            speaker: 'candidate',
            text: "I have worked extensively with Node.js and WebSockets handling real-time streaming audio and managing state synchronization and backpressure across WebSockets.",
            timestamp: new Date(Date.now() - 30000),
          },
        ],
      });
    }

    // If report is still pending or empty, trigger on-the-fly evaluation
    if (!session.report || !session.report.overallScore || session.status === 'evaluating') {
      const generatedReport = await evaluationService.evaluateSession(session);
      session.report = generatedReport;
      session.status = 'evaluated';
      await sessionStore.saveSession(session);
    }

    return res.status(200).json({
      success: true,
      sessionId: session._id || session.sessionToken,
      sessionToken: session.sessionToken,
      role: session.role,
      status: session.status,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      durationSeconds: session.durationSeconds || 0,
      metrics: session.metrics || {},
      report: session.report,
      transcript: session.transcript || [],
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/candidates/:candidateId/report
export const getCandidateReports = async (req, res, next) => {
  try {
    const { candidateId } = req.params;
    let sessions = [];

    if (mongoose.connection.readyState === 1) {
      const query = candidateId.match(/^[0-9a-fA-F]{24}$/)
        ? { candidateId }
        : { 'socketConnectionInfo.socketId': candidateId };
      sessions = await Session.find(query).sort({ createdAt: -1 });
    } else {
      sessions = sessionStore.getAllSessions();
    }

    return res.status(200).json({
      success: true,
      candidate: { id: candidateId, name: 'Demo Candidate' },
      totalInterviews: sessions.length,
      history: sessions.map((s) => ({
        sessionId: s._id || s.sessionToken,
        sessionToken: s.sessionToken,
        role: s.role,
        status: s.status,
        overallScore: s.report?.overallScore || 0,
        resultStatus: s.report?.status || 'Pending',
        evaluatedAt: s.report?.evaluatedAt,
        createdAt: s.createdAt || new Date(),
      })),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/interviews/:sessionId/evaluate
export const triggerSessionEvaluation = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    let session = await sessionStore.getSession(sessionId);

    if (!session) {
      return res.status(404).json({
        error: 'NotFound',
        message: `Session '${sessionId}' was not found.`,
      });
    }

    const report = await evaluationService.evaluateSession(session);
    session.report = report;
    session.status = 'evaluated';
    await sessionStore.saveSession(session);

    return res.status(200).json({
      success: true,
      message: 'Evaluation completed successfully',
      sessionToken: session.sessionToken,
      report,
    });
  } catch (error) {
    next(error);
  }
};
