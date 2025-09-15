import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// API Client for Backend Communication
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export const apiClient = {
  async request(endpoint: string, options: RequestInit = {}) {
    const token = localStorage.getItem('auth_token')
    
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || errorData.message || `HTTP ${response.status}`)
    }

    return response.json()
  },

  // Auth endpoints
  async login(email: string, password: string) {
    const response = await this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    
    if (response.success && response.data) {
      localStorage.setItem('auth_token', response.data.token)
    }
    
    return response
  },

  async register(email: string, password: string, name: string) {
    const response = await this.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    })
    
    if (response.success && response.data) {
      localStorage.setItem('auth_token', response.data.token)
    }
    
    return response
  },

  async logout() {
    const response = await this.request('/api/auth/logout', {
      method: 'POST',
    })
    
    localStorage.removeItem('auth_token')
    return response
  },

  async getCurrentUser() {
    return this.request('/api/auth/me')
  },

  // Chat endpoints
  async createSession(title: string) {
    return this.request('/api/chat/sessions', {
      method: 'POST',
      body: JSON.stringify({ title }),
    })
  },

  async sendMessage(sessionId: string, message: string) {
    return this.request(`/api/chat/sessions/${sessionId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    })
  },

  async getSessions(page = 1, limit = 20) {
    return this.request(`/api/chat/sessions?page=${page}&limit=${limit}`)
  },

  async getMessages(sessionId: string, page = 1, limit = 50) {
    return this.request(`/api/chat/sessions/${sessionId}/messages?page=${page}&limit=${limit}`)
  },

  async deleteSession(sessionId: string) {
    return this.request(`/api/chat/sessions/${sessionId}`, {
      method: 'DELETE',
    })
  },

  // Subscription endpoints
  async getPlans() {
    return this.request('/api/subscription/plans')
  },

  async getCurrentSubscription() {
    return this.request('/api/subscription/current')
  },

  async createCheckout(planId: string, successUrl: string, cancelUrl: string) {
    return this.request('/api/subscription/create-checkout', {
      method: 'POST',
      body: JSON.stringify({ 
        plan_id: planId, 
        success_url: successUrl, 
        cancel_url: cancelUrl 
      }),
    })
  },

  async cancelSubscription() {
    return this.request('/api/subscription/cancel', {
      method: 'POST',
    })
  },

  // User endpoints
  async updateProfile(updates: { name?: string; email?: string }) {
    return this.request('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    })
  },

  async getUserStats() {
    return this.request('/api/user/stats')
  },

  async getUsageStats() {
    return this.request('/api/chat/usage')
  },

  async getQuickResponse(message: string) {
    return this.request('/api/chat/quick-response', {
      method: 'POST',
      body: JSON.stringify({ message }),
    })
  },

  // Direct OpenAI integration
  async getOpenAIResponse(message: string) {
    const apiKey = import.meta.env.VITE_OPENAI_API_KEY
    
    if (!apiKey) {
      throw new Error('OpenAI API key not found. Please add VITE_OPENAI_API_KEY to your environment variables.')
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are BudgetBot, an AI budgeting assistant. Help users with budgeting, savings, debt management, investments, and financial planning. Provide practical, actionable advice.'
          },
          {
            role: 'user',
            content: message
          }
        ],
        max_tokens: 500,
        temperature: 0.7
      })
    })

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`)
    }

    const data = await response.json()
    return {
      success: true,
      data: {
        content: data.choices[0].message.content,
        tokens_used: data.usage?.total_tokens
      }
    }
  }
}

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          name: string
          subscription_plan: 'free' | 'pro' | 'premium'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          name: string
          subscription_plan?: 'free' | 'pro' | 'premium'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          name?: string
          subscription_plan?: 'free' | 'pro' | 'premium'
          created_at?: string
          updated_at?: string
        }
      }
      chat_sessions: {
        Row: {
          id: string
          user_id: string
          title: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          created_at?: string
          updated_at?: string
        }
      }
      messages: {
        Row: {
          id: string
          session_id: string
          content: string
          role: 'user' | 'assistant'
          created_at: string
        }
        Insert: {
          id?: string
          session_id: string
          content: string
          role: 'user' | 'assistant'
          created_at?: string
        }
        Update: {
          id?: string
          session_id?: string
          content?: string
          role?: 'user' | 'assistant'
          created_at?: string
        }
      }
    }
  }
}
