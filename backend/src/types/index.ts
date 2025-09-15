// Database Types and Interfaces

export interface User {
  id: string
  email: string
  name: string
  subscription_plan: 'free' | 'pro' | 'premium'
  stripe_customer_id?: string
  subscription_status?: 'active' | 'canceled' | 'past_due' | 'unpaid'
  subscription_end_date?: Date
  created_at: Date
  updated_at: Date
}

export interface ChatSession {
  id: string
  user_id: string
  title: string
  message_count: number
  created_at: Date
  updated_at: Date
}

export interface Message {
  id: string
  session_id: string
  content: string
  role: 'user' | 'assistant'
  tokens_used?: number
  created_at: Date
}

export interface SubscriptionPlan {
  id: string
  name: string
  price: number
  currency: string
  interval: 'month' | 'year'
  features: string[]
  limits: {
    sessions_per_month: number
    messages_per_session: number
    ai_features: boolean
    priority_support: boolean
  }
}

export interface PaymentIntent {
  id: string
  user_id: string
  amount: number
  currency: string
  status: 'pending' | 'succeeded' | 'failed' | 'canceled'
  stripe_payment_intent_id: string
  created_at: Date
}

export interface UsageStats {
  user_id: string
  sessions_used: number
  messages_sent: number
  tokens_consumed: number
  month: string
  created_at: Date
  updated_at: Date
}

// API Request/Response Types
export interface AuthRequest {
  email: string
  password: string
  name?: string
}

export interface AuthResponse {
  user: Omit<User, 'stripe_customer_id'>
  token: string
  expires_in: number
}

export interface ChatRequest {
  message: string
  session_id?: string
}

export interface ChatResponse {
  message: string
  session_id: string
  message_id: string
  tokens_used?: number
}

export interface CreateSessionRequest {
  title: string
}

export interface UpdateProfileRequest {
  name?: string
  email?: string
}

export interface SubscriptionRequest {
  plan_id: string
  payment_method_id?: string
}

// Error Types
export interface APIError {
  error: string
  message: string
  statusCode: number
  details?: any
}

// JWT Payload
export interface JWTPayload {
  user_id: string
  email: string
  subscription_plan: string
  iat: number
  exp: number
}

// OpenAI Response Types
export interface OpenAIResponse {
  id: string
  object: string
  created: number
  model: string
  choices: Array<{
    index: number
    message: {
      role: string
      content: string
    }
    finish_reason: string
  }>
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

// Stripe Types
export interface StripeCustomer {
  id: string
  email: string
  name?: string
  created: number
}

export interface StripeSubscription {
  id: string
  customer: string
  status: string
  current_period_start: number
  current_period_end: number
  plan: {
    id: string
    amount: number
    currency: string
    interval: string
  }
}



