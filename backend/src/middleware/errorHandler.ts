import { Request, Response, NextFunction } from 'express'
import { ResponseUtils } from '@/utils'
import { logger } from '@/utils/logger'

/**
 * 404 Not Found middleware
 */
export const notFound = (req: Request, res: Response, next: NextFunction): void => {
  const error = new Error(`Not Found - ${req.originalUrl}`)
  res.status(404).json(
    ResponseUtils.createErrorResponse(
      `Route ${req.method} ${req.originalUrl} not found`,
      404
    )
  )
}

/**
 * Global error handler middleware
 */
export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let statusCode = 500
  let message = 'Internal Server Error'
  let details: any = undefined

  // Handle different types of errors
  if (error.name === 'ValidationError') {
    statusCode = 400
    message = 'Validation Error'
    details = error.message
  } else if (error.name === 'CastError') {
    statusCode = 400
    message = 'Invalid ID format'
  } else if (error.name === 'JsonWebTokenError') {
    statusCode = 401
    message = 'Invalid token'
  } else if (error.name === 'TokenExpiredError') {
    statusCode = 401
    message = 'Token expired'
  } else if (error.name === 'UnauthorizedError') {
    statusCode = 401
    message = 'Unauthorized'
  } else if (error.name === 'ForbiddenError') {
    statusCode = 403
    message = 'Forbidden'
  } else if (error.name === 'NotFoundError') {
    statusCode = 404
    message = 'Resource not found'
  } else if (error.name === 'ConflictError') {
    statusCode = 409
    message = 'Resource conflict'
  } else if (error.name === 'RateLimitError') {
    statusCode = 429
    message = 'Too many requests'
  } else if (error.message) {
    message = error.message
  }

  // Log error details
  logger.error('Error occurred:', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?.user_id,
    statusCode
  })

  // Don't leak error details in production
  if (process.env.NODE_ENV === 'production' && statusCode === 500) {
    message = 'Internal Server Error'
    details = undefined
  }

  res.status(statusCode).json(
    ResponseUtils.createErrorResponse(message, statusCode, details)
  )
}

/**
 * Async error wrapper
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

/**
 * Custom error classes
 */
export class AppError extends Error {
  public statusCode: number
  public isOperational: boolean

  constructor(message: string, statusCode: number = 500) {
    super(message)
    this.statusCode = statusCode
    this.isOperational = true

    Error.captureStackTrace(this, this.constructor)
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400)
    this.name = 'ValidationError'
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(message, 401)
    this.name = 'UnauthorizedError'
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super(message, 403)
    this.name = 'ForbiddenError'
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(message, 404)
    this.name = 'NotFoundError'
  }
}

export class ConflictError extends AppError {
  constructor(message: string = 'Resource conflict') {
    super(message, 409)
    this.name = 'ConflictError'
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Too many requests') {
    super(message, 429)
    this.name = 'RateLimitError'
  }
}

/**
 * Database error handler
 */
export const handleDatabaseError = (error: any): AppError => {
  if (error.code === '23505') { // Unique constraint violation
    return new ConflictError('Resource already exists')
  } else if (error.code === '23503') { // Foreign key constraint violation
    return new ValidationError('Referenced resource does not exist')
  } else if (error.code === '23502') { // Not null constraint violation
    return new ValidationError('Required field is missing')
  } else if (error.code === '42P01') { // Undefined table
    return new AppError('Database table not found', 500)
  } else if (error.code === '42703') { // Undefined column
    return new AppError('Database column not found', 500)
  } else {
    return new AppError('Database error occurred', 500)
  }
}

/**
 * Supabase error handler
 */
export const handleSupabaseError = (error: any): AppError => {
  if (error.code === 'PGRST116') { // Row not found
    return new NotFoundError('Resource not found')
  } else if (error.code === 'PGRST301') { // Permission denied
    return new ForbiddenError('Permission denied')
  } else if (error.message?.includes('JWT')) {
    return new UnauthorizedError('Invalid authentication token')
  } else {
    return new AppError('Database operation failed', 500)
  }
}



