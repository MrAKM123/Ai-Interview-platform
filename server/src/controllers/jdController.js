import { geminiJdService } from '../services/ai/geminiJdService.js';
import { jdStore } from '../services/jdStore.js';
import { resumeStore } from '../services/resumeStore.js';

/**
 * @desc    Analyze job description text and compare against candidate skills
 * @route   POST /api/jd/analyze
 * @access  Private
 */
export const analyzeJobDescription = async (req, res, next) => {
  try {
    const { title, company, resumeId } = req.body;
    const jdText = req.body.jdText || req.body.rawText;
    const userId = req.user._id || req.user.id;

    if (!jdText || jdText.trim().length < 30) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid job description (at least 30 characters).',
      });
    }

    // Retrieve candidate skills from resume if resumeId is provided, else fallback to user profile
    let candidateSkills = req.user.skills || [];
    if (resumeId) {
      const resume = await resumeStore.findById(resumeId);
      if (resume && resume.parsedData?.skills?.length > 0) {
        candidateSkills = resume.parsedData.skills;
      }
    }

    console.log(`[JdController] Analyzing job description for user: ${userId}`);

    // Call Gemini AI service
    const analysisResult = await geminiJdService.analyzeJobDescription({
      jdText,
      candidateSkills,
      candidateTitle: req.user.targetRole || '',
    });

    // Persist in JD store / MongoDB
    const jdRecord = await jdStore.saveJd({
      userId,
      title: title || analysisResult.title || 'Software Engineer',
      company: company || analysisResult.company || '',
      rawText: jdText.trim(),
      extractedSkills: analysisResult.extractedSkills,
      technicalRequirements: analysisResult.technicalRequirements,
      experienceExpectations: analysisResult.experienceExpectations,
      resumeComparison: analysisResult.resumeComparison,
    });

    return res.status(201).json({
      success: true,
      message: 'Job description analyzed and readiness gap assessment generated.',
      jobDescription: jdRecord,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all analyzed JDs for the authenticated user
 * @route   GET /api/jd
 * @access  Private
 */
export const getMyJobDescriptions = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const jds = await jdStore.findByUserId(userId);

    return res.status(200).json({
      success: true,
      count: jds.length,
      jobDescriptions: jds,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single JD by ID
 * @route   GET /api/jd/:id
 * @access  Private
 */
export const getJdById = async (req, res, next) => {
  try {
    const userId = (req.user._id || req.user.id).toString();
    const jd = await jdStore.findById(req.params.id);

    if (!jd) {
      return res.status(404).json({
        success: false,
        error: 'Job description record not found.',
      });
    }

    if (jd.userId?.toString() !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this job description.',
      });
    }

    return res.status(200).json({
      success: true,
      jobDescription: jd,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete JD by ID
 * @route   DELETE /api/jd/:id
 * @access  Private
 */
export const deleteJd = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const deleted = await jdStore.deleteJd(req.params.id, userId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Job description record not found or already deleted.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Job description record deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
