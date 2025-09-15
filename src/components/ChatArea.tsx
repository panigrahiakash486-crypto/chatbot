import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Plus, Loader2 } from 'lucide-react'
import { MessageBubble } from './MessageBubble'
import { useAuth } from '../contexts/AuthContext'
import { useChat } from '../hooks/useChat'
import { apiClient } from '../lib/supabase'

interface ChatAreaProps {
  sessionId: string | null
  onSessionChange: (sessionId: string | null) => void
}

export function ChatArea({ sessionId, onSessionChange }: ChatAreaProps) {
  const [message, setMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const { profile, isDemoMode } = useAuth()
  const { messages, sendMessage, isLoading } = useChat(sessionId)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = async () => {
    if (!message.trim() || isLoading) return

    const userMessage = message.trim()
    setMessage('')
    setIsTyping(true)

    try {
      // If no session exists, create one first
      if (!sessionId && !isDemoMode) {
        const sessionResponse = await apiClient.createSession(userMessage.substring(0, 50))
        if (sessionResponse.success && sessionResponse.data) {
          onSessionChange(sessionResponse.data.id)
        }
      }
      
      await sendMessage(userMessage)
    } catch (error) {
      console.error('Error sending message:', error)
    } finally {
      setIsTyping(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const canSendMessage = () => {
    if (isDemoMode) return true
    if (!profile) return false
    
    // Check session limits based on subscription plan
    const sessionCount = 1 // This would be calculated from actual sessions
    switch (profile.subscription_plan) {
      case 'free':
        return sessionCount < 5
      case 'pro':
      case 'premium':
        return true
      default:
        return false
    }
  }

  return (
    <div className="flex-1 flex flex-col h-screen">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="border-b border-border bg-accent/20 px-6 py-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">BudgetBot Assistant</h1>
            <p className="text-sm text-muted-foreground">
              Your AI-powered budgeting companion
            </p>
          </div>
          
          <div className="flex items-center space-x-3">
            {isDemoMode && (
              <div className="px-3 py-1 bg-primary/10 border border-primary/20 rounded-full">
                <span className="text-xs text-primary font-medium">DEMO MODE</span>
              </div>
            )}
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onSessionChange(null)}
              className="p-2 bg-accent/50 hover:bg-accent border border-border rounded-lg transition-colors"
              title="New Chat"
            >
              <Plus className="w-5 h-5" />
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        <AnimatePresence>
          {messages.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center h-full text-center space-y-4"
            >
              <div className="w-16 h-16 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-2xl flex items-center justify-center">
                <span className="text-2xl">💰</span>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">Welcome to BudgetBot!</h3>
                <p className="text-muted-foreground max-w-md">
                  I'm your AI budgeting assistant. Ask me about budgeting, savings, 
                  debt management, investments, or any financial planning questions.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 max-w-md">
                {[
                  "How do I create a budget?",
                  "What's the 50/30/20 rule?",
                  "How to save for retirement?",
                  "Debt payoff strategies"
                ].map((suggestion) => (
                  <motion.button
                    key={suggestion}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setMessage(suggestion)}
                    className="px-3 py-2 bg-accent/30 hover:bg-accent/50 border border-border rounded-lg text-sm transition-colors"
                  >
                    {suggestion}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {messages.map((msg, index) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            index={index}
          />
        ))}

        {isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center space-x-2 text-muted-foreground"
          >
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">BudgetBot is thinking...</span>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="border-t border-border bg-accent/20 px-6 py-4"
      >
        <div className="flex items-end space-x-3">
          <div className="flex-1 relative">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me about budgeting, savings, or financial planning..."
              className="w-full px-4 py-3 bg-input border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all duration-300 resize-none"
              rows={1}
              style={{ minHeight: '48px', maxHeight: '120px' }}
              disabled={!canSendMessage()}
            />
            <div className="absolute bottom-2 right-2 text-xs text-muted-foreground">
              {message.length}/500
            </div>
          </div>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleSendMessage}
            disabled={!message.trim() || isLoading || !canSendMessage()}
            className="p-3 bg-primary hover:bg-primary/80 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all duration-300 hover:shadow-glow"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </motion.button>
        </div>
        
        {!canSendMessage() && !isDemoMode && (
          <div className="mt-2 text-sm text-red-400">
            You've reached your session limit. Upgrade your plan for unlimited sessions.
          </div>
        )}
      </motion.div>
    </div>
  )
}
