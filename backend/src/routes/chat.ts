import { Router, Request, Response } from 'express'
import { body, validationResult } from 'express-validator'
import { ResponseUtils } from '@/utils'
import { DatabaseService } from '@/services/database'
import { AIService } from '@/services/ai'
import { asyncHandler, ValidationError, NotFoundError, ForbiddenError } from '@/middleware/errorHandler'
import { authenticateToken, requirePlan } from '@/middleware/auth'
import { logger } from '@/utils/logger'

const router = Router()

/**
 * @route   POST /api/chat/sessions
 * @desc    Create a new chat session
 * @access  Private
 */
router.post('/sessions', authenticateToken, [
  body('title')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Title must be between 1 and 100 characters')
], asyncHandler(async (req: Request, res: Response) => {
  // Check validation errors
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json(
      ResponseUtils.createErrorResponse('Validation failed', 400, errors.array())
    )
  }

  const { title } = req.body
  const userId = req.user!.user_id

  try {
    // Check subscription limits
    const limits = await DatabaseService.checkSubscriptionLimits(userId)
    if (!limits.can_create_session) {
      return res.status(403).json(
        ResponseUtils.createErrorResponse(
          'Session limit reached. Upgrade your plan for unlimited sessions.',
          403,
          {
            sessions_used: limits.sessions_used,
            sessions_limit: limits.sessions_limit,
            plan_name: limits.plan_name
          }
        )
      )
    }

    // Create chat session
    const session = await DatabaseService.createChatSession(userId, title)

    // Update usage stats
    await DatabaseService.updateUsageStats(userId, { sessions_used: 1 })

    logger.info('Chat session created', { userId, sessionId: session.id, title })

    res.status(201).json(
      ResponseUtils.createResponse(true, {
        id: session.id,
        title: session.title,
        message_count: session.message_count,
        created_at: session.created_at,
        updated_at: session.updated_at
      }, 'Chat session created successfully', 201)
    )
  } catch (error) {
    logger.error('Create session error:', error)
    throw error
  }
}))

/**
 * @route   GET /api/chat/sessions
 * @desc    Get user's chat sessions
 * @access  Private
 */
router.get('/sessions', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.user_id
  const page = parseInt(req.query.page as string) || 1
  const limit = parseInt(req.query.limit as string) || 20
  const offset = (page - 1) * limit

  try {
    const sessions = await DatabaseService.getChatSessions(userId, limit, offset)

    res.json(
      ResponseUtils.createResponse(true, {
        sessions,
        pagination: {
          page,
          limit,
          total: sessions.length,
          hasMore: sessions.length === limit
        }
      }, 'Chat sessions retrieved successfully')
    )
  } catch (error) {
    logger.error('Get sessions error:', error)
    throw error
  }
}))

/**
 * @route   GET /api/chat/sessions/:id
 * @desc    Get specific chat session
 * @access  Private
 */
router.get('/sessions/:id', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params
  const userId = req.user!.user_id

  try {
    const session = await DatabaseService.getChatSession(id, userId)
    if (!session) {
      throw new NotFoundError('Chat session not found')
    }

    res.json(
      ResponseUtils.createResponse(true, session, 'Chat session retrieved successfully')
    )
  } catch (error) {
    logger.error('Get session error:', error)
    throw error
  }
}))

/**
 * @route   PUT /api/chat/sessions/:id
 * @desc    Update chat session title
 * @access  Private
 */
router.put('/sessions/:id', authenticateToken, [
  body('title')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Title must be between 1 and 100 characters')
], asyncHandler(async (req: Request, res: Response) => {
  // Check validation errors
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json(
      ResponseUtils.createErrorResponse('Validation failed', 400, errors.array())
    )
  }

  const { id } = req.params
  const { title } = req.body
  const userId = req.user!.user_id

  try {
    const session = await DatabaseService.updateChatSession(id, userId, { title })

    logger.info('Chat session updated', { userId, sessionId: id, title })

    res.json(
      ResponseUtils.createResponse(true, session, 'Chat session updated successfully')
    )
  } catch (error) {
    logger.error('Update session error:', error)
    throw error
  }
}))

/**
 * @route   DELETE /api/chat/sessions/:id
 * @desc    Delete chat session
 * @access  Private
 */
router.delete('/sessions/:id', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params
  const userId = req.user!.user_id

  try {
    await DatabaseService.deleteChatSession(id, userId)

    logger.info('Chat session deleted', { userId, sessionId: id })

    res.json(
      ResponseUtils.createResponse(true, null, 'Chat session deleted successfully')
    )
  } catch (error) {
    logger.error('Delete session error:', error)
    throw error
  }
}))

/**
 * @route   GET /api/chat/sessions/:id/messages
 * @desc    Get messages for a chat session
 * @access  Private
 */
router.get('/sessions/:id/messages', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params
  const userId = req.user!.user_id
  const page = parseInt(req.query.page as string) || 1
  const limit = parseInt(req.query.limit as string) || 50
  const offset = (page - 1) * limit

  try {
    const messages = await DatabaseService.getMessages(id, userId, limit, offset)

    res.json(
      ResponseUtils.createResponse(true, {
        messages,
        pagination: {
          page,
          limit,
          total: messages.length,
          hasMore: messages.length === limit
        }
      }, 'Messages retrieved successfully')
    )
  } catch (error) {
    logger.error('Get messages error:', error)
    throw error
  }
}))

/**
 * @route   POST /api/chat/sessions/:id/messages
 * @desc    Send a message and get AI response
 * @access  Private
 */
router.post('/sessions/:id/messages', authenticateToken, [
  body('message')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Message must be between 1 and 2000 characters')
], asyncHandler(async (req: Request, res: Response) => {
  // Check validation errors
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json(
      ResponseUtils.createErrorResponse('Validation failed', 400, errors.array())
    )
  }

  const { id: sessionId } = req.params
  const { message } = req.body
  const userId = req.user!.user_id

  try {
    // Verify session exists and belongs to user
    const session = await DatabaseService.getChatSession(sessionId, userId)
    if (!session) {
      throw new NotFoundError('Chat session not found')
    }

    // Create user message
    const userMessage = await DatabaseService.createMessage({
      session_id: sessionId,
      content: message,
      role: 'user'
    })

    // Get AI response
    const aiResponse = await AIService.generateBudgetingResponse(message, userId)

    // Create AI message
    const aiMessage = await DatabaseService.createMessage({
      session_id: sessionId,
      content: aiResponse.content,
      role: 'assistant',
      tokens_used: aiResponse.tokens_used
    })

    // Update usage stats
    await DatabaseService.updateUsageStats(userId, {
      messages_sent: 1,
      tokens_consumed: aiResponse.tokens_used || 0
    })

    logger.info('Message sent and AI response generated', {
      userId,
      sessionId,
      messageLength: message.length,
      tokensUsed: aiResponse.tokens_used
    })

    res.status(201).json(
      ResponseUtils.createResponse(true, {
        user_message: {
          id: userMessage.id,
          content: userMessage.content,
          role: userMessage.role,
          created_at: userMessage.created_at
        },
        ai_message: {
          id: aiMessage.id,
          content: aiMessage.content,
          role: aiMessage.role,
          tokens_used: aiMessage.tokens_used,
          created_at: aiMessage.created_at
        }
      }, 'Message sent and AI response generated', 201)
    )
  } catch (error) {
    logger.error('Send message error:', error)
    throw error
  }
}))

/**
 * @route   POST /api/chat/quick-response
 * @desc    Get quick AI response without creating a session
 * @access  Private
 */
router.post('/quick-response', authenticateToken, [
  body('message')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Message must be between 1 and 2000 characters')
], asyncHandler(async (req: Request, res: Response) => {
  // Check validation errors
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json(
      ResponseUtils.createErrorResponse('Validation failed', 400, errors.array())
    )
  }

  const { message } = req.body
  const userId = req.user!.user_id

  try {
    // Get AI response
    const aiResponse = await AIService.generateBudgetingResponse(message, userId)

    logger.info('Quick AI response generated', {
      userId,
      messageLength: message.length,
      tokensUsed: aiResponse.tokens_used
    })

    res.json(
      ResponseUtils.createResponse(true, {
        content: aiResponse.content,
        tokens_used: aiResponse.tokens_used
      }, 'AI response generated successfully')
    )
  } catch (error) {
    logger.error('Quick response error:', error)
    throw error
  }
}))

/**
 * @route   GET /api/chat/usage
 * @desc    Get user's usage statistics
 * @access  Private
 */
router.get('/usage', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.user_id
  const month = req.query.month as string

  try {
    const usageStats = await DatabaseService.getUsageStats(userId, month)
    const limits = await DatabaseService.checkSubscriptionLimits(userId)

    res.json(
      ResponseUtils.createResponse(true, {
        current_month: usageStats || {
          sessions_used: 0,
          messages_sent: 0,
          tokens_consumed: 0
        },
        limits: {
          sessions_limit: limits.sessions_limit,
          plan_name: limits.plan_name
        }
      }, 'Usage statistics retrieved successfully')
    )
  } catch (error) {
    logger.error('Get usage error:', error)
    throw error
  }
}))

export default router



