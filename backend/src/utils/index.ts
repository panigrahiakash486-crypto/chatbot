import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { v4 as uuidv4 } from 'uuid'
import { JWTPayload } from '@/types'

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key'
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'

export class AuthUtils {
  /**
   * Generate JWT token
   */
  static generateToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
      issuer: 'budgetbot-api',
      audience: 'budgetbot-client'
    })
  }

  /**
   * Verify JWT token
   */
  static verifyToken(token: string): JWTPayload {
    try {
      return jwt.verify(token, JWT_SECRET) as JWTPayload
    } catch (error) {
      throw new Error('Invalid or expired token')
    }
  }

  /**
   * Hash password
   */
  static async hashPassword(password: string): Promise<string> {
    const saltRounds = 12
    return bcrypt.hash(password, saltRounds)
  }

  /**
   * Compare password with hash
   */
  static async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash)
  }

  /**
   * Generate random API key
   */
  static generateApiKey(): string {
    return `bb_${uuidv4().replace(/-/g, '')}`
  }

  /**
   * Hash API key for storage
   */
  static async hashApiKey(apiKey: string): Promise<string> {
    return bcrypt.hash(apiKey, 10)
  }

  /**
   * Compare API key with hash
   */
  static async compareApiKey(apiKey: string, hash: string): Promise<boolean> {
    return bcrypt.compare(apiKey, hash)
  }

  /**
   * Extract token from Authorization header
   */
  static extractTokenFromHeader(authHeader: string | undefined): string | null {
    if (!authHeader) return null
    
    const parts = authHeader.split(' ')
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return null
    }
    
    return parts[1]
  }

  /**
   * Generate password reset token
   */
  static generatePasswordResetToken(): string {
    return uuidv4()
  }

  /**
   * Generate email verification token
   */
  static generateEmailVerificationToken(): string {
    return uuidv4()
  }
}

export class ValidationUtils {
  /**
   * Validate email format
   */
  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  /**
   * Validate password strength
   */
  static isValidPassword(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = []
    
    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long')
    }
    
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter')
    }
    
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter')
    }
    
    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number')
    }
    
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character')
    }
    
    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Sanitize string input
   */
  static sanitizeString(input: string): string {
    return input.trim().replace(/[<>]/g, '')
  }

  /**
   * Validate UUID format
   */
  static isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    return uuidRegex.test(uuid)
  }
}

export class ResponseUtils {
  /**
   * Create standardized API response
   */
  static createResponse<T>(
    success: boolean,
    data?: T,
    message?: string,
    statusCode: number = 200
  ) {
    return {
      success,
      data,
      message,
      timestamp: new Date().toISOString(),
      statusCode
    }
  }

  /**
   * Create error response
   */
  static createErrorResponse(
    message: string,
    statusCode: number = 400,
    details?: any
  ) {
    return {
      success: false,
      error: message,
      details,
      timestamp: new Date().toISOString(),
      statusCode
    }
  }

  /**
   * Create pagination metadata
   */
  static createPaginationMeta(
    page: number,
    limit: number,
    total: number
  ) {
    const totalPages = Math.ceil(total / limit)
    
    return {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    }
  }
}

export class DateUtils {
  /**
   * Get current month in YYYY-MM format
   */
  static getCurrentMonth(): string {
    return new Date().toISOString().slice(0, 7)
  }

  /**
   * Format date for display
   */
  static formatDate(date: Date): string {
    return date.toISOString().split('T')[0]
  }

  /**
   * Format datetime for display
   */
  static formatDateTime(date: Date): string {
    return date.toISOString()
  }

  /**
   * Check if date is in current month
   */
  static isCurrentMonth(date: Date): boolean {
    const now = new Date()
    return date.getMonth() === now.getMonth() && 
           date.getFullYear() === now.getFullYear()
  }
}

export class RateLimitUtils {
  /**
   * Generate rate limit key for user
   */
  static generateUserKey(userId: string, endpoint: string): string {
    return `rate_limit:${userId}:${endpoint}`
  }

  /**
   * Generate rate limit key for IP
   */
  static generateIPKey(ip: string, endpoint: string): string {
    return `rate_limit:ip:${ip}:${endpoint}`
  }
}



