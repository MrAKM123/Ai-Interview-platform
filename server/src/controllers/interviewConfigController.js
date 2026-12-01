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
      interactionMode = 'audio',
      experienceLevel = req.user.experienceLevel || 'mid',
      difficulty = 'medium',
      durationMinutes = 30,
      questionCount = 5,
      topics = [],
      resumeId = null,
      jobDescriptionId = null,
    } = req.body;

    const cleanMode = interactionMode === 'text' ? 'text' : 'audio';

    const normalizedTopics = Array.isArray(topics)
      ? topics.map((t) => String(t).trim()).filter(Boolean)
      : [];
    const effectiveTopics =
      normalizedTopics.length > 0
        ? normalizedTopics
        : req.user.skills && req.user.skills.length > 0
        ? req.user.skills
        : ['System Design', 'APIs'];

    console.log(
      `[InterviewConfigController] Configuring interview for user: ${userId} (${role}, ${interviewType}, ${difficulty}, ${questionCount}q, ${durationMinutes}m, topics: ${effectiveTopics.join(', ')})`
    );

    // 1. Fetch optional contextual sources (auto-fallback to latest if user selected resume/JD mode without picking one)
    let resumeData = null;
    if (resumeId) {
      resumeData = await resumeStore.findById(resumeId);
    } else if (interviewType === 'resume') {
      const userResumes = await resumeStore.findByUserId(userId);
      if (userResumes?.length > 0) resumeData = userResumes[0];
    }

    let jdData = null;
    if (jobDescriptionId) {
      jdData = await jdStore.findById(jobDescriptionId);
    } else if (interviewType === 'job_description') {
      const userJds = await jdStore.findByUserId(userId);
      if (userJds?.length > 0) jdData = userJds[0];
    }

    // 2. Generate structured questions using Gemini AI (or requirement-aware local generator)
    const effectiveCount = Math.min(10, Math.max(2, Number(questionCount) || 5));
    const effectiveDuration = Math.min(90, Math.max(10, Number(durationMinutes) || 30));

    const generatedQuestions = await geminiQuestionService.generateInterviewQuestions({
      role,
      interviewType,
      experienceLevel,
      difficulty,
      questionCount: effectiveCount,
      topics: effectiveTopics,
      resumeData,
      jdData,
    });

    // 3. Persist Interview Configuration
    const interviewRecord = await interviewStore.saveInterview({
      userId,
      role,
      interviewType,
      interactionMode: cleanMode,
      experienceLevel,
      difficulty,
      durationMinutes: effectiveDuration,
      questionCount: generatedQuestions.length,
      topics: effectiveTopics,
      resumeId: resumeData?._id || resumeData?.id || resumeId || undefined,
      jobDescriptionId: jdData?._id || jdData?.id || jobDescriptionId || undefined,
      generatedQuestions,
      status: 'configured',
    });

    // 4. Pre-initialize live session in SessionStore with exact setup and first question
    const sessionToken = `session_${interviewRecord._id || interviewRecord.id}_${uuidv4().slice(0, 8)}`;
    const firstQuestion = generatedQuestions[0]?.questionText || 'Let us start by discussing your background and core technical architectural experience.';

    await sessionStore.saveSession({
      sessionToken,
      interviewId: interviewRecord._id || interviewRecord.id,
      userId,
      role,
      interviewType,
      interactionMode: cleanMode,
      experienceLevel,
      difficulty,
      durationMinutes: effectiveDuration,
      topics: effectiveTopics,
      status: 'in_progress',
      startedAt: new Date(),
      transcript: [
        {
          speaker: 'ai',
          text: `Hi there! I'm Ananya, your interviewer at HireYou for the ${role} position (${difficulty} ${interviewType} round). We have ${generatedQuestions.length} questions prepared${effectiveTopics.length ? ` covering ${effectiveTopics.slice(0, 3).join(', ')}` : ''}. To begin: ${firstQuestion}`,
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

