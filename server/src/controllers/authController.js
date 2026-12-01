import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { userStore } from '../services/userStore.js';
import { generateToken } from '../utils/jwt.js';

/**
 * @desc    Register new user
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password, targetRole, experienceLevel, skills } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Please provide full name, email, and password.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters.',
      });
    }

    const existingUser = await userStore.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'An account with this email address already exists.',
      });
    }

    const user = await userStore.createUser({
      name: name.trim(),
      email: email.trim(),
      password,
      targetRole: targetRole || 'Full-Stack Developer',
      experienceLevel: experienceLevel || 'mid',
      skills: Array.isArray(skills) ? skills : [],
    });

    const token = generateToken(user._id || user.id);

    return res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id || user.id,
        name: user.name,
        email: user.email,
        targetRole: user.targetRole,
        experienceLevel: user.experienceLevel,
        skills: user.skills,
        bio: user.bio,
        avatar: user.avatar,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Please provide both email and password.',
      });
    }

    const user = await userStore.findByEmail(email, true);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password.',
      });
    }

    const token = generateToken(user._id || user.id);

    return res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id || user.id,
        name: user.name,
        email: user.email,
        targetRole: user.targetRole,
        experienceLevel: user.experienceLevel,
        skills: user.skills,
        bio: user.bio,
        avatar: user.avatar,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current logged in user
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = async (req, res, next) => {
  try {
    const user = req.user;
    return res.status(200).json({
      success: true,
      user: {
        id: user._id || user.id,
        name: user.name,
        email: user.email,
        targetRole: user.targetRole,
        experienceLevel: user.experienceLevel,
        skills: user.skills,
        bio: user.bio,
        avatar: user.avatar,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
export const updateProfile = async (req, res, next) => {
  try {
    const { name, targetRole, experienceLevel, skills, bio, avatar } = req.body;
    const userId = req.user._id || req.user.id;

    const updateFields = {};
    if (name) updateFields.name = name.trim();
    if (targetRole) updateFields.targetRole = targetRole.trim();
    if (experienceLevel) updateFields.experienceLevel = experienceLevel;
    if (Array.isArray(skills)) updateFields.skills = skills;
    if (bio !== undefined) updateFields.bio = bio.trim();
    if (avatar !== undefined) updateFields.avatar = avatar;

    const updatedUser = await userStore.updateUser(userId, updateFields);

    return res.status(200).json({
      success: true,
      user: {
        id: updatedUser._id || updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        targetRole: updatedUser.targetRole,
        experienceLevel: updatedUser.experienceLevel,
        skills: updatedUser.skills,
        bio: updatedUser.bio,
        avatar: updatedUser.avatar,
        createdAt: updatedUser.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Forgot Password request
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Please provide an email address.',
      });
    }

    const user = await userStore.findByEmail(email);
    if (!user) {
      // Don't disclose user existence for security
      return res.status(200).json({
        success: true,
        message: 'If an account exists with this email, password reset instructions have been generated.',
      });
    }

    // Generate random reset token
    const resetToken = crypto.randomBytes(20).toString('hex');
    const resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    const resetPasswordExpire = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await userStore.updateUser(user._id || user.id, {
      resetPasswordToken,
      resetPasswordExpire,
    });

    const baseClientUrl =
      process.env.CLIENT_URL || `${req.protocol}://${req.get('host')}`;
    const resetUrl = `${baseClientUrl.split(',')[0].trim()}/reset-password/${resetToken}`;

    return res.status(200).json({
      success: true,
      message: 'Password reset token generated successfully.',
      resetUrl,
      resetToken, // Returned in API for easy testing in development
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reset password using token
 * @route   POST /api/auth/reset-password/:token
 * @access  Public
 */
export const resetPassword = async (req, res, next) => {
  try {
    const rawToken = req.params.token;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a new password with at least 6 characters.',
      });
    }

    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const user = await userStore.findByResetToken(hashedToken);

    if (!user) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired password reset token.',
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const updatedUser = await userStore.updateUser(user._id || user.id, {
      password: hashedPassword,
      resetPasswordToken: undefined,
      resetPasswordExpire: undefined,
    });

    const token = generateToken(updatedUser._id || updatedUser.id);

    return res.status(200).json({
      success: true,
      message: 'Password reset successful. You are now logged in.',
      token,
      user: {
        id: updatedUser._id || updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        targetRole: updatedUser.targetRole,
        experienceLevel: updatedUser.experienceLevel,
        skills: updatedUser.skills,
      },
    });
  } catch (error) {
    next(error);
  }
};
