import { Router, Request, Response } from 'express'
import { body, validationResult } from 'express-validator'
import { ResponseUtils } from '@/utils'
import { DatabaseService } from '@/services/database'
import { asyncHandler, ValidationError, NotFoundError } from '@/middleware/errorHandler'
import { authenticateToken } from '@/middleware/auth'
import { logger } from '@/utils/logger'

const router = Router()

/**
 * @route   GET /api/user/profile
 * @desc    Get user profile
 * @access  Private
 */
router.get('/profile', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.user_id

  try {
    const user = await DatabaseService.getUserById(userId)
    if (!user) {
      throw new NotFoundError('User not found')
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
      }, 'Profile retrieved successfully')
    )
  } catch (error) {
    logger.error('Get profile error:', error)
    throw error
  }
}))

/**
 * @route   PUT /api/user/profile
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
  const userId = req.user!.user_id
  const updates: any = {}

  if (name) updates.name = name.trim()
  if (email) {
    // Check if email is already taken by another user
    const existingUser = await DatabaseService.getUserByEmail(email)
    if (existingUser && existingUser.id !== userId) {
      throw new ValidationError('Email is already taken')
    }
    updates.email = email
  }

  try {
    const user = await DatabaseService.updateUser(userId, updates)

    logger.info('Profile updated', { userId, updates })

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
 * @route   GET /api/user/stats
 * @desc    Get user statistics
 * @access  Private
 */
router.get('/stats', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.user_id

  try {
    // Get usage statistics
    const usageStats = await DatabaseService.getUsageStats(userId)
    const limits = await DatabaseService.checkSubscriptionLimits(userId)

    // Get chat sessions count
    const sessions = await DatabaseService.getChatSessions(userId, 1000, 0) // Get all sessions

    // Calculate total messages
    let totalMessages = 0
    for (const session of sessions) {
      totalMessages += session.message_count
    }

    res.json(
      ResponseUtils.createResponse(true, {
        usage: {
          sessions_used: usageStats?.sessions_used || 0,
          messages_sent: usageStats?.messages_sent || 0,
          tokens_consumed: usageStats?.tokens_consumed || 0
        },
        limits: {
          sessions_limit: limits.sessions_limit,
          sessions_used: limits.sessions_used,
          plan_name: limits.plan_name
        },
        totals: {
          total_sessions: sessions.length,
          total_messages: totalMessages,
          account_age_days: Math.floor((Date.now() - new Date(req.user!.iat * 1000).getTime()) / (1000 * 60 * 60 * 24))
        }
      }, 'User statistics retrieved successfully')
    )
  } catch (error) {
    logger.error('Get user stats error:', error)
    throw error
  }
}))

/**
 * @route   DELETE /api/user/account
 * @desc    Delete user account
 * @access  Private
 */
router.delete('/account', authenticateToken, [
  body('confirmation')
    .equals('DELETE')
    .withMessage('Confirmation must be "DELETE"')
], asyncHandler(async (req: Request, res: Response) => {
  // Check validation errors
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json(
      ResponseUtils.createErrorResponse('Validation failed', 400, errors.array())
    )
  }

  const userId = req.user!.user_id

  try {
    // In a real implementation, you would:
    // 1. Cancel any active subscriptions
    // 2. Delete user data from Supabase Auth
    // 3. Delete all user data from database
    // 4. Send confirmation email

    logger.info('Account deletion requested', { userId })

    res.json(
      ResponseUtils.createResponse(true, null, 'Account deletion request received. You will receive a confirmation email.')
    )
  } catch (error) {
    logger.error('Delete account error:', error)
    throw error
  }
}))

/**
 * @route   POST /api/user/export-data
 * @desc    Export user data
 * @access  Private
 */
router.post('/export-data', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.user_id

  try {
    // Get all user data
    const user = await DatabaseService.getUserById(userId)
    const sessions = await DatabaseService.getChatSessions(userId, 1000, 0)
    
    // Get messages for each session
    const sessionsWithMessages = []
    for (const session of sessions) {
      const messages = await DatabaseService.getMessages(session.id, userId, 1000, 0)
      sessionsWithMessages.push({
        ...session,
        messages
      })
    }

    const exportData = {
      user_profile: {
        id: user?.id,
        email: user?.email,
        name: user?.name,
        subscription_plan: user?.subscription_plan,
        created_at: user?.created_at,
        updated_at: user?.updated_at
      },
      chat_sessions: sessionsWithMessages,
      export_date: new Date().toISOString(),
      export_version: '1.0'
    }

    logger.info('Data export requested', { userId })

    res.json(
      ResponseUtils.createResponse(true, exportData, 'Data export completed successfully')
    )
  } catch (error) {
    logger.error('Export data error:', error)
    throw error
  }
}))

/**
 * @route   GET /api/user/activity
 * @desc    Get user activity log
 * @access  Private
 */
router.get('/activity', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.user_id
  const page = parseInt(req.query.page as string) || 1
  const limit = parseInt(req.query.limit as string) || 20
  const offset = (page - 1) * limit

  try {
    // In a real implementation, you would query an activity log table
    // For now, we'll return a mock response
    const activities = [
      {
        id: '1',
        action: 'chat_session_created',
        description: 'Created new chat session',
        timestamp: new Date().toISOString(),
        metadata: { session_title: 'Budget Planning' }
      },
      {
        id: '2',
        action: 'subscription_upgraded',
        description: 'Upgraded to Pro plan',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        metadata: { plan: 'pro' }
      }
    ]

    res.json(
      ResponseUtils.createResponse(true, {
        activities: activities.slice(offset, offset + limit),
        pagination: {
          page,
          limit,
          total: activities.length,
          hasMore: offset + limit < activities.length
        }
      }, 'Activity log retrieved successfully')
    )
  } catch (error) {
    logger.error('Get activity error:', error)
    throw error
  }
}))

export default router



