import { Router, Request, Response } from 'express'
import { body, validationResult } from 'express-validator'
import { AuthUtils, ValidationUtils, ResponseUtils } from '@/utils'
import { DatabaseService } from '@/services/database'
import { asyncHandler, ValidationError, ConflictError, UnauthorizedError } from '@/middleware/errorHandler'
import { authenticateToken } from '@/middleware/auth'
import { logger } from '@/utils/logger'

const router = Router()

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post('/register', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long'),
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters')
], asyncHandler(async (req: Request, res: Response) => {
  // Check validation errors
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json(
      ResponseUtils.createErrorResponse('Validation failed', 400, errors.array())
    )
  }

  const { email, password, name } = req.body

  // Validate password strength
  const passwordValidation = ValidationUtils.isValidPassword(password)
  if (!passwordValidation.valid) {
    return res.status(400).json(
      ResponseUtils.createErrorResponse('Password validation failed', 400, passwordValidation.errors)
    )
  }

  try {
    // Check if user already exists
    const existingUser = await DatabaseService.getUserByEmail(email)
    if (existingUser) {
      throw new ConflictError('User with this email already exists')
    }

    // Hash password
    const hashedPassword = await AuthUtils.hashPassword(password)

    // Create user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password: hashedPassword,
      user_metadata: { name }
    })

    if (authError) {
      logger.error('Supabase auth error:', authError)
      throw new Error('Failed to create user account')
    }

    if (!authData.user) {
      throw new Error('Failed to create user account')
    }

    // Create user profile
    const user = await DatabaseService.createUser({
      id: authData.user.id,
      email,
      name
    })

    // Generate JWT token
    const token = AuthUtils.generateToken({
      user_id: user.id,
      email: user.email,
      subscription_plan: user.subscription_plan
    })

    logger.info('User registered successfully', { userId: user.id, email })

    res.status(201).json(
      ResponseUtils.createResponse(true, {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          subscription_plan: user.subscription_plan,
          created_at: user.created_at
        },
        token,
        expires_in: 7 * 24 * 60 * 60 // 7 days in seconds
      }, 'User registered successfully', 201)
    )
  } catch (error) {
    logger.error('Registration error:', error)
    throw error
  }
}))

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post('/login', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
], asyncHandler(async (req: Request, res: Response) => {
  // Check validation errors
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json(
      ResponseUtils.createErrorResponse('Validation failed', 400, errors.array())
    )
  }

  const { email, password } = req.body

  try {
    // Get user from database
    const user = await DatabaseService.getUserByEmail(email)
    if (!user) {
      throw new UnauthorizedError('Invalid email or password')
    }

    // Verify password with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (authError || !authData.user) {
      throw new UnauthorizedError('Invalid email or password')
    }

    // Generate JWT token
    const token = AuthUtils.generateToken({
      user_id: user.id,
      email: user.email,
      subscription_plan: user.subscription_plan
    })

    logger.info('User logged in successfully', { userId: user.id, email })

    res.json(
      ResponseUtils.createResponse(true, {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          subscription_plan: user.subscription_plan,
          created_at: user.created_at
        },
        token,
        expires_in: 7 * 24 * 60 * 60 // 7 days in seconds
      }, 'Login successful')
    )
  } catch (error) {
    logger.error('Login error:', error)
    throw error
  }
}))

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post('/logout', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  try {
    // In a real implementation, you might want to:
    // 1. Add the token to a blacklist
    // 2. Clear any server-side sessions
    // 3. Log the logout event

    logger.info('User logged out', { userId: req.user?.user_id })

    res.json(
      ResponseUtils.createResponse(true, null, 'Logout successful')
    )
  } catch (error) {
    logger.error('Logout error:', error)
    throw error
  }
}))

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  try {
    const user = await DatabaseService.getUserById(req.user!.user_id)
    if (!user) {
      throw new UnauthorizedError('User not found')
    }

    res.json(
      ResponseUtils.createResponse(true, {
        id: user.id,
        email: user.email,
        name: user.name,
        subscription_plan: user.subscription_plan,
        subscription_status: user.subscription_status,
        subscription_end_date: user.subscription_end_date,
        created_at: user.created_at,
        updated_at: user.updated_at
      }, 'User profile retrieved successfully')
    )
  } catch (error) {
    logger.error('Get profile error:', error)
    throw error
  }
}))

/**
 * @route   PUT /api/auth/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put('/profile', authenticateToken, [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email')
], asyncHandler(async (req: Request, res: Response) => {
  // Check validation errors
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json(
      ResponseUtils.createErrorResponse('Validation failed', 400, errors.array())
    )
  }

  const { name, email } = req.body
  const updates: any = {}

  if (name) updates.name = ValidationUtils.sanitizeString(name)
  if (email) {
    // Check if email is already taken by another user
    const existingUser = await DatabaseService.getUserByEmail(email)
    if (existingUser && existingUser.id !== req.user!.user_id) {
      throw new ConflictError('Email is already taken')
    }
    updates.email = email
  }

  try {
    const user = await DatabaseService.updateUser(req.user!.user_id, updates)

    logger.info('User profile updated', { userId: user.id, updates })

    res.json(
      ResponseUtils.createResponse(true, {
        id: user.id,
        email: user.email,
        name: user.name,
        subscription_plan: user.subscription_plan,
        updated_at: user.updated_at
      }, 'Profile updated successfully')
    )
  } catch (error) {
    logger.error('Update profile error:', error)
    throw error
  }
}))

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh JWT token
 * @access  Private
 */
router.post('/refresh', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  try {
    // Get fresh user data
    const user = await DatabaseService.getUserById(req.user!.user_id)
    if (!user) {
      throw new UnauthorizedError('User not found')
    }

    // Generate new token
    const token = AuthUtils.generateToken({
      user_id: user.id,
      email: user.email,
      subscription_plan: user.subscription_plan
    })

    logger.info('Token refreshed', { userId: user.id })

    res.json(
      ResponseUtils.createResponse(true, {
        token,
        expires_in: 7 * 24 * 60 * 60 // 7 days in seconds
      }, 'Token refreshed successfully')
    )
  } catch (error) {
    logger.error('Token refresh error:', error)
    throw error
  }
}))

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Request password reset
 * @access  Public
 */
router.post('/forgot-password', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email')
], asyncHandler(async (req: Request, res: Response) => {
  // Check validation errors
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json(
      ResponseUtils.createErrorResponse('Validation failed', 400, errors.array())
    )
  }

  const { email } = req.body

  try {
    // Check if user exists
    const user = await DatabaseService.getUserByEmail(email)
    if (!user) {
      // Don't reveal if user exists or not for security
      return res.json(
        ResponseUtils.createResponse(true, null, 'If the email exists, a password reset link has been sent')
      )
    }

    // Generate password reset token
    const resetToken = AuthUtils.generatePasswordResetToken()
    
    // In a real implementation, you would:
    // 1. Store the reset token in the database with expiration
    // 2. Send an email with the reset link
    // 3. Use a proper email service

    logger.info('Password reset requested', { userId: user.id, email })

    res.json(
      ResponseUtils.createResponse(true, null, 'If the email exists, a password reset link has been sent')
    )
  } catch (error) {
    logger.error('Forgot password error:', error)
    throw error
  }
}))

export default router



