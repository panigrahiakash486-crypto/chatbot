import { createClient } from '@supabase/supabase-js'
import { User, ChatSession, Message, SubscriptionPlan, UsageStats } from '@/types'
import { logger } from '@/utils/logger'

const supabaseUrl = process.env.SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase configuration')
}

// Create Supabase client with service role key for admin operations
export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

export class DatabaseService {
  /**
   * User Management
   */
  static async createUser(userData: {
    id: string
    email: string
    name: string
  }): Promise<User> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .insert({
          id: userData.id,
          email: userData.email,
          name: userData.name,
          subscription_plan: 'free'
        })
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      logger.error('Error creating user:', error)
      throw error
    }
  }

  static async getUserById(userId: string): Promise<User | null> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) {
        if (error.code === 'PGRST116') return null
        throw error
      }
      return data
    } catch (error) {
      logger.error('Error fetching user:', error)
      throw error
    }
  }

  static async getUserByEmail(email: string): Promise<User | null> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', email)
        .single()

      if (error) {
        if (error.code === 'PGRST116') return null
        throw error
      }
      return data
    } catch (error) {
      logger.error('Error fetching user by email:', error)
      throw error
    }
  }

  static async updateUser(userId: string, updates: Partial<User>): Promise<User> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      logger.error('Error updating user:', error)
      throw error
    }
  }

  /**
   * Chat Session Management
   */
  static async createChatSession(userId: string, title: string): Promise<ChatSession> {
    try {
      const { data, error } = await supabase
        .from('chat_sessions')
        .insert({
          user_id: userId,
          title: title
        })
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      logger.error('Error creating chat session:', error)
      throw error
    }
  }

  static async getChatSessions(userId: string, limit: number = 50, offset: number = 0): Promise<ChatSession[]> {
    try {
      const { data, error } = await supabase
        .from('chat_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .range(offset, offset + limit - 1)

      if (error) throw error
      return data || []
    } catch (error) {
      logger.error('Error fetching chat sessions:', error)
      throw error
    }
  }

  static async getChatSession(sessionId: string, userId: string): Promise<ChatSession | null> {
    try {
      const { data, error } = await supabase
        .from('chat_sessions')
        .select('*')
        .eq('id', sessionId)
        .eq('user_id', userId)
        .single()

      if (error) {
        if (error.code === 'PGRST116') return null
        throw error
      }
      return data
    } catch (error) {
      logger.error('Error fetching chat session:', error)
      throw error
    }
  }

  static async updateChatSession(sessionId: string, userId: string, updates: Partial<ChatSession>): Promise<ChatSession> {
    try {
      const { data, error } = await supabase
        .from('chat_sessions')
        .update(updates)
        .eq('id', sessionId)
        .eq('user_id', userId)
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      logger.error('Error updating chat session:', error)
      throw error
    }
  }

  static async deleteChatSession(sessionId: string, userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('chat_sessions')
        .delete()
        .eq('id', sessionId)
        .eq('user_id', userId)

      if (error) throw error
    } catch (error) {
      logger.error('Error deleting chat session:', error)
      throw error
    }
  }

  /**
   * Message Management
   */
  static async createMessage(messageData: {
    session_id: string
    content: string
    role: 'user' | 'assistant'
    tokens_used?: number
  }): Promise<Message> {
    try {
      const { data, error } = await supabase
        .from('messages')
        .insert(messageData)
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      logger.error('Error creating message:', error)
      throw error
    }
  }

  static async getMessages(sessionId: string, userId: string, limit: number = 100, offset: number = 0): Promise<Message[]> {
    try {
      // First verify the session belongs to the user
      const session = await this.getChatSession(sessionId, userId)
      if (!session) {
        throw new Error('Session not found or access denied')
      }

      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true })
        .range(offset, offset + limit - 1)

      if (error) throw error
      return data || []
    } catch (error) {
      logger.error('Error fetching messages:', error)
      throw error
    }
  }

  /**
   * Subscription Management
   */
  static async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    try {
      const { data, error } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('active', true)
        .order('price', { ascending: true })

      if (error) throw error
      return data || []
    } catch (error) {
      logger.error('Error fetching subscription plans:', error)
      throw error
    }
  }

  static async updateUserSubscription(userId: string, subscriptionData: {
    subscription_plan: 'free' | 'pro' | 'premium'
    stripe_customer_id?: string
    subscription_status?: 'active' | 'canceled' | 'past_due' | 'unpaid'
    subscription_end_date?: Date
  }): Promise<User> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update(subscriptionData)
        .eq('id', userId)
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      logger.error('Error updating user subscription:', error)
      throw error
    }
  }

  /**
   * Usage Statistics
   */
  static async getUsageStats(userId: string, month?: string): Promise<UsageStats | null> {
    try {
      const targetMonth = month || new Date().toISOString().slice(0, 7)
      
      const { data, error } = await supabase
        .from('usage_stats')
        .select('*')
        .eq('user_id', userId)
        .eq('month', targetMonth)
        .single()

      if (error) {
        if (error.code === 'PGRST116') return null
        throw error
      }
      return data
    } catch (error) {
      logger.error('Error fetching usage stats:', error)
      throw error
    }
  }

  static async updateUsageStats(userId: string, updates: {
    sessions_used?: number
    messages_sent?: number
    tokens_consumed?: number
  }): Promise<UsageStats> {
    try {
      const month = new Date().toISOString().slice(0, 7)
      
      // Try to update existing record
      const { data: existingData, error: selectError } = await supabase
        .from('usage_stats')
        .select('*')
        .eq('user_id', userId)
        .eq('month', month)
        .single()

      if (selectError && selectError.code !== 'PGRST116') {
        throw selectError
      }

      if (existingData) {
        // Update existing record
        const { data, error } = await supabase
          .from('usage_stats')
          .update({
            sessions_used: (existingData.sessions_used || 0) + (updates.sessions_used || 0),
            messages_sent: (existingData.messages_sent || 0) + (updates.messages_sent || 0),
            tokens_consumed: (existingData.tokens_consumed || 0) + (updates.tokens_consumed || 0)
          })
          .eq('id', existingData.id)
          .select()
          .single()

        if (error) throw error
        return data
      } else {
        // Create new record
        const { data, error } = await supabase
          .from('usage_stats')
          .insert({
            user_id: userId,
            month: month,
            sessions_used: updates.sessions_used || 0,
            messages_sent: updates.messages_sent || 0,
            tokens_consumed: updates.tokens_consumed || 0
          })
          .select()
          .single()

        if (error) throw error
        return data
      }
    } catch (error) {
      logger.error('Error updating usage stats:', error)
      throw error
    }
  }

  /**
   * Check subscription limits
   */
  static async checkSubscriptionLimits(userId: string): Promise<{
    can_create_session: boolean
    sessions_used: number
    sessions_limit: number
    plan_name: string
  }> {
    try {
      const { data, error } = await supabase
        .rpc('check_subscription_limits', { user_uuid: userId })

      if (error) throw error
      return data[0]
    } catch (error) {
      logger.error('Error checking subscription limits:', error)
      throw error
    }
  }
}



