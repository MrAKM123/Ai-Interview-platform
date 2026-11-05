import { v4 as uuidv4 } from 'uuid';
import { geminiQuestionService } from '../services/ai/geminiQuestionService.js';
import { interviewStore } from '../services/interviewStore.js';
import { resumeStore } from '../services/resumeStore.js';
import { jdStore } from '../services/jdStore.js';
import { sessionStore } from '../services/sessionStore.js';

/**
 * @desc    Configure interview, generate tailored questions, and initialize live session
 * @route   POST /api/interview/configure
 * @access  Private
 */
export const configureAndCreateInterview = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const {
      role = req.user.targetRole || 'Full-Stack Developer',
      interviewType = 'technical',
      experienceLevel = req.user.experienceLevel || 'mid',
      difficulty = 'medium',
      durationMinutes = 30,
      questionCount = 5,
      topics = [],
      resumeId = null,
      jobDescriptionId = null,
    } = req.body;

    console.log(`[InterviewConfigController] Configuring interview for user: ${userId} (${role}, ${interviewType}, ${difficulty})`);

    // 1. Fetch optional contextual sources
    let resumeData = null;
    if (resumeId) {
      resumeData = await resumeStore.findById(resumeId);
    }

    let jdData = null;
    if (jobDescriptionId) {
      jdData = await jdStore.findById(jobDescriptionId);
    }

    // 2. Generate structured questions using Gemini AI
    const generatedQuestions = await geminiQuestionService.generateInterviewQuestions({
      role,
      interviewType,
      experienceLevel,
      difficulty,
      questionCount: Math.min(10, Math.max(2, Number(questionCount) || 5)),
      topics: Array.isArray(topics) && topics.length > 0 ? topics : req.user.skills || ['System Design', 'APIs'],
      resumeData,
      jdData,
    });

    // 3. Persist Interview Configuration
    const interviewRecord = await interviewStore.saveInterview({
      userId,
      role,
      interviewType,
      experienceLevel,
      difficulty,
      durationMinutes: Number(durationMinutes) || 30,
      questionCount: generatedQuestions.length,
      topics: Array.isArray(topics) ? topics : [],
      resumeId: resumeId || undefined,
      jobDescriptionId: jobDescriptionId || undefined,
      generatedQuestions,
      status: 'configured',
    });

    // 4. Pre-initialize live session in SessionStore with first question
    const sessionToken = `session_${interviewRecord._id || interviewRecord.id}_${uuidv4().slice(0, 8)}`;
    const firstQuestion = generatedQuestions[0]?.questionText || 'Let us start by discussing your background and core technical architectural experience.';

    await sessionStore.saveSession({
      sessionToken,
      interviewId: interviewRecord._id || interviewRecord.id,
      userId,
      role,
      status: 'in_progress',
      startedAt: new Date(),
      transcript: [
        {
          speaker: 'ai',
          text: `Hi there! I'm Alex, your technical interviewer at HireYou for the ${role} position. We have tailored ${generatedQuestions.length} questions across your chosen topics. To begin: ${firstQuestion}`,
          timestamp: new Date(),
        },
      ],
      configuredQuestions: generatedQuestions,
      currentQuestionIndex: 0,
    });

    return res.status(201).json({
      success: true,
      message: 'Interview configured and questions generated successfully.',
      interview: interviewRecord,
      sessionToken,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user's configured interviews
 * @route   GET /api/interview/configured
 * @access  Private
 */
export const getMyInterviews = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const interviews = await interviewStore.findByUserId(userId);

    return res.status(200).json({
      success: true,
      count: interviews.length,
      interviews,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get interview configuration by ID
 * @route   GET /api/interview/configured/:id
 * @access  Private
 */
export const getInterviewById = async (req, res, next) => {
  try {
    const interview = await interviewStore.findById(req.params.id);

    if (!interview) {
      return res.status(404).json({
        success: false,
        error: 'Interview configuration not found.',
      });
    }

    return res.status(200).json({
      success: true,
      interview,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get live interview session by sessionToken
 * @route   GET /api/interview/session/:sessionToken
 * @access  Private
 */
export const getSessionByToken = async (req, res, next) => {
  try {
    const { sessionToken } = req.params;
    const session = await sessionStore.getSession(sessionToken);

    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Interview session not found.',
      });
    }

    return res.status(200).json({
      success: true,
      session,
    });
  } catch (error) {
    next(error);
  }
};

