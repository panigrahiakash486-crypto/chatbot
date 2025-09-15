// API Service for Backend Communication
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
  statusCode: number
}

export interface AuthResponse {
  user: {
    id: string
    email: string
    name: string
    subscription_plan: 'free' | 'pro' | 'premium'
    created_at: string
  }
  token: string
  expires_in: number
}

export interface ChatSession {
  id: string
  title: string
  message_count: number
  created_at: string
  updated_at: string
}

export interface Message {
  id: string
  content: string
  role: 'user' | 'assistant'
  created_at: string
  tokens_used?: number
}

export interface SubscriptionPlan {
  id: string
  name: string
  price: number
  currency: string
  interval: string
  features: string[]
  limits: {
    sessions_per_month: number
    messages_per_session: number
    ai_features: boolean
    priority_support: boolean
  }
}

class ApiClient {
  private baseURL: string
  private token: string | null = null

  constructor(baseURL: string) {
    this.baseURL = baseURL
    this.token = localStorage.getItem('auth_token')
  }

  private async request<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseURL}${endpoint}`
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    }

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.message || `HTTP ${response.status}`)
      }

      return data
    } catch (error) {
      console.error('API Request failed:', error)
      throw error
    }
  }

  // Authentication methods
  async login(email: string, password: string): Promise<ApiResponse<AuthResponse>> {
    const response = await this.request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })

    if (response.success && response.data) {
      this.token = response.data.token
      localStorage.setItem('auth_token', response.data.token)
    }

    return response
  }

  async register(email: string, password: string, name: string): Promise<ApiResponse<AuthResponse>> {
    const response = await this.request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    })

    if (response.success && response.data) {
      this.token = response.data.token
      localStorage.setItem('auth_token', response.data.token)
    }

    return response
  }

  async logout(): Promise<ApiResponse> {
    const response = await this.request('/api/auth/logout', {
      method: 'POST',
    })

    this.token = null
    localStorage.removeItem('auth_token')

    return response
  }

  async getCurrentUser(): Promise<ApiResponse<any>> {
    return this.request('/api/auth/me')
  }

  async updateProfile(updates: { name?: string; email?: string }): Promise<ApiResponse<any>> {
    return this.request('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    })
  }

  // Chat methods
  async createChatSession(title: string): Promise<ApiResponse<ChatSession>> {
    return this.request<ChatSession>('/api/chat/sessions', {
      method: 'POST',
      body: JSON.stringify({ title }),
    })
  }

  async getChatSessions(page: number = 1, limit: number = 20): Promise<ApiResponse<{ sessions: ChatSession[]; pagination: any }>> {
    return this.request(`/api/chat/sessions?page=${page}&limit=${limit}`)
  }

  async getChatSession(sessionId: string): Promise<ApiResponse<ChatSession>> {
    return this.request(`/api/chat/sessions/${sessionId}`)
  }

  async updateChatSession(sessionId: string, title: string): Promise<ApiResponse<ChatSession>> {
    return this.request(`/api/chat/sessions/${sessionId}`, {
      method: 'PUT',
      body: JSON.stringify({ title }),
    })
  }

  async deleteChatSession(sessionId: string): Promise<ApiResponse> {
    return this.request(`/api/chat/sessions/${sessionId}`, {
      method: 'DELETE',
    })
  }

  async getMessages(sessionId: string, page: number = 1, limit: number = 50): Promise<ApiResponse<{ messages: Message[]; pagination: any }>> {
    return this.request(`/api/chat/sessions/${sessionId}/messages?page=${page}&limit=${limit}`)
  }

  async sendMessage(sessionId: string, message: string): Promise<ApiResponse<{
    user_message: Message
    ai_message: Message
  }>> {
    return this.request(`/api/chat/sessions/${sessionId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    })
  }

  async getQuickResponse(message: string): Promise<ApiResponse<{ content: string; tokens_used?: number }>> {
    return this.request('/api/chat/quick-response', {
      method: 'POST',
      body: JSON.stringify({ message }),
    })
  }

  async getUsageStats(): Promise<ApiResponse<any>> {
    return this.request('/api/chat/usage')
  }

  // Subscription methods
  async getSubscriptionPlans(): Promise<ApiResponse<{ plans: SubscriptionPlan[] }>> {
    return this.request('/api/subscription/plans')
  }

  async getCurrentSubscription(): Promise<ApiResponse<any>> {
    return this.request('/api/subscription/current')
  }

  async createCheckoutSession(planId: string, successUrl: string, cancelUrl: string): Promise<ApiResponse<{ checkout_url: string; session_id: string }>> {
    return this.request('/api/subscription/create-checkout', {
      method: 'POST',
      body: JSON.stringify({
        plan_id: planId,
        success_url: successUrl,
        cancel_url: cancelUrl,
      }),
    })
  }

  async cancelSubscription(): Promise<ApiResponse<any>> {
    return this.request('/api/subscription/cancel', {
      method: 'POST',
    })
  }

  async reactivateSubscription(): Promise<ApiResponse<any>> {
    return this.request('/api/subscription/reactivate', {
      method: 'POST',
    })
  }

  async getInvoices(limit: number = 10): Promise<ApiResponse<any>> {
    return this.request(`/api/subscription/invoices?limit=${limit}`)
  }

  async getUsageHistory(months: number = 6): Promise<ApiResponse<any>> {
    return this.request(`/api/subscription/usage?months=${months}`)
  }

  // User methods
  async getUserProfile(): Promise<ApiResponse<any>> {
    return this.request('/api/user/profile')
  }

  async updateUserProfile(updates: { name?: string; email?: string }): Promise<ApiResponse<any>> {
    return this.request('/api/user/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    })
  }

  async getUserStats(): Promise<ApiResponse<any>> {
    return this.request('/api/user/stats')
  }

  async exportUserData(): Promise<ApiResponse<any>> {
    return this.request('/api/user/export-data', {
      method: 'POST',
    })
  }

  async deleteAccount(confirmation: string): Promise<ApiResponse> {
    return this.request('/api/user/account', {
      method: 'DELETE',
      body: JSON.stringify({ confirmation }),
    })
  }

  // Utility methods
  setToken(token: string) {
    this.token = token
    localStorage.setItem('auth_token', token)
  }

  clearToken() {
    this.token = null
    localStorage.removeItem('auth_token')
  }

  isAuthenticated(): boolean {
    return !!this.token
  }
}

// Create and export the API client instance
export const apiClient = new ApiClient(API_URL)




