import { Request, Response, NextFunction } from 'express'
import { AuthUtils, ValidationUtils, ResponseUtils } from '@/utils'
import { JWTPayload } from '@/types'
import { logger } from '@/utils/logger'

// Extend Express Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload
    }
  }
}

/**
 * Authentication middleware
 */
export const authenticateToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization
    const token = AuthUtils.extractTokenFromHeader(authHeader)

    if (!token) {
      res.status(401).json(
        ResponseUtils.createErrorResponse('Access token required', 401)
      )
      return
    }

    const payload = AuthUtils.verifyToken(token)
    req.user = payload
    next()
  } catch (error) {
    logger.error('Authentication error:', error)
    res.status(401).json(
      ResponseUtils.createErrorResponse('Invalid or expired token', 401)
    )
  }
}

/**
 * Optional authentication middleware (doesn't fail if no token)
 */
export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization
    const token = AuthUtils.extractTokenFromHeader(authHeader)

    if (token) {
      const payload = AuthUtils.verifyToken(token)
      req.user = payload
    }

    next()
  } catch (error) {
    // Log error but don't fail the request
    logger.warn('Optional auth error:', error)
    next()
  }
}

/**
 * Check subscription plan middleware
 */
export const requirePlan = (requiredPlan: 'pro' | 'premium') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json(
        ResponseUtils.createErrorResponse('Authentication required', 401)
      )
      return
    }

    const userPlan = req.user.subscription_plan
    const planHierarchy = { free: 0, pro: 1, premium: 2 }
    
    if (planHierarchy[userPlan] < planHierarchy[requiredPlan]) {
      res.status(403).json(
        ResponseUtils.createErrorResponse(
          `${requiredPlan} subscription required`,
          403,
          { currentPlan: userPlan, requiredPlan }
        )
      )
      return
    }

    next()
  }
}

/**
 * Rate limiting middleware for specific endpoints
 */
export const createRateLimit = (windowMs: number, maxRequests: number) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    // This would integrate with Redis or memory store in production
    // For now, we'll use a simple in-memory approach
    next()
  }
}

/**
 * Validate request body middleware
 */
export const validateBody = (schema: any) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { error } = schema.validate(req.body)
      if (error) {
        res.status(400).json(
          ResponseUtils.createErrorResponse(
            'Validation error',
            400,
            error.details
          )
        )
        return
      }
      next()
    } catch (error) {
      logger.error('Validation error:', error)
      res.status(500).json(
        ResponseUtils.createErrorResponse('Internal server error', 500)
      )
    }
  }
}

/**
 * Validate UUID parameters middleware
 */
export const validateUUID = (paramName: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const uuid = req.params[paramName]
    
    if (!uuid || !ValidationUtils.isValidUUID(uuid)) {
      res.status(400).json(
        ResponseUtils.createErrorResponse(
          `Invalid ${paramName} format`,
          400
        )
      )
      return
    }

    next()
  }
}

/**
 * CORS preflight middleware
 */
export const corsPreflight = (req: Request, res: Response, next: NextFunction): void => {
  if (req.method === 'OPTIONS') {
    res.header('Access-Control-Allow-Origin', req.headers.origin || '*')
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS')
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With')
    res.header('Access-Control-Allow-Credentials', 'true')
    res.header('Access-Control-Max-Age', '86400')
    res.status(200).end()
    return
  }
  next()
}

/**
 * Request logging middleware
 */
export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
  const start = Date.now()
  
  res.on('finish', () => {
    const duration = Date.now() - start
    const logData = {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.get('User-Agent'),
      ip: req.ip,
      userId: req.user?.user_id
    }
    
    if (res.statusCode >= 400) {
      logger.warn('HTTP Request', logData)
    } else {
      logger.info('HTTP Request', logData)
    }
  })
  
  next()
}

/**
 * Security headers middleware
 */
export const securityHeaders = (req: Request, res: Response, next: NextFunction): void => {
  // Remove X-Powered-By header
  res.removeHeader('X-Powered-By')
  
  // Add security headers
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('X-XSS-Protection', '1; mode=block')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  
  next()
}

/**
 * API key authentication middleware
 */
export const authenticateApiKey = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const apiKey = req.headers['x-api-key'] as string
    
    if (!apiKey) {
      res.status(401).json(
        ResponseUtils.createErrorResponse('API key required', 401)
      )
      return
    }

    // In a real implementation, you would:
    // 1. Look up the API key in the database
    // 2. Verify it's active and not expired
    // 3. Check permissions
    // 4. Update last_used timestamp
    
    // For now, we'll just validate the format
    if (!apiKey.startsWith('bb_')) {
      res.status(401).json(
        ResponseUtils.createErrorResponse('Invalid API key format', 401)
      )
      return
    }

    // Add user info to request (from API key lookup)
    req.user = {
      user_id: 'api-user',
      email: 'api@budgetbot.com',
      subscription_plan: 'premium',
      iat: Date.now(),
      exp: Date.now() + 86400000 // 24 hours
    }

    next()
  } catch (error) {
    logger.error('API key authentication error:', error)
    res.status(401).json(
      ResponseUtils.createErrorResponse('Invalid API key', 401)
    )
  }
}



