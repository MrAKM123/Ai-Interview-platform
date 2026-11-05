import { extractTextFromPDF } from '../services/resumeParser.js';
import { geminiResumeService } from '../services/ai/geminiResumeService.js';
import { resumeStore } from '../services/resumeStore.js';
import { userStore } from '../services/userStore.js';

/**
 * @desc    Upload PDF resume, extract text, and run Gemini AI analysis
 * @route   POST /api/resume/upload
 * @access  Private
 */
export const uploadAndAnalyzeResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Please upload a PDF resume document (max 10MB).',
      });
    }

    const userId = req.user._id || req.user.id;
    const fileName = req.file.originalname;
    const fileSize = req.file.size;

    console.log(`[ResumeController] Processing resume upload for user: ${userId} (${fileName}, ${fileSize} bytes)`);

    // 1. Extract raw text from PDF
    const extractedText = await extractTextFromPDF(req.file.buffer);

    // 2. Perform AI Analysis with Google Gemini
    const { parsedData, analysis } = await geminiResumeService.analyzeResume(extractedText);

    // 3. Persist record in Resume Store / MongoDB
    const resumeDoc = await resumeStore.saveResume({
      userId,
      fileName,
      fileSize,
      extractedText,
      parsedData,
      analysis,
    });

    // 4. Optionally update user profile skills if user profile has empty skills
    if (parsedData.skills && parsedData.skills.length > 0) {
      const user = await userStore.findById(userId);
      if (user && (!user.skills || user.skills.length === 0)) {
        await userStore.updateUser(userId, {
          skills: parsedData.skills.slice(0, 10),
        });
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Resume analyzed and diagnostic report generated successfully.',
      resume: resumeDoc,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all resumes uploaded by authenticated user
 * @route   GET /api/resume
 * @access  Private
 */
export const getMyResumes = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const resumes = await resumeStore.findByUserId(userId);

    return res.status(200).json({
      success: true,
      count: resumes.length,
      resumes,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single resume analysis by ID
 * @route   GET /api/resume/:id
 * @access  Private
 */
export const getResumeById = async (req, res, next) => {
  try {
    const userId = (req.user._id || req.user.id).toString();
    const resume = await resumeStore.findById(req.params.id);

    if (!resume) {
      return res.status(404).json({
        success: false,
        error: 'Resume record not found.',
      });
    }

    if (resume.userId?.toString() !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this resume record.',
      });
    }

    return res.status(200).json({
      success: true,
      resume,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a resume record
 * @route   DELETE /api/resume/:id
 * @access  Private
 */
export const deleteResume = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const deleted = await resumeStore.deleteResume(req.params.id, userId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Resume record not found or already deleted.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Resume record deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
