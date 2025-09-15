import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, MessageCircle, Calendar, Trash2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { apiClient } from '../lib/supabase'

interface ChatHistoryProps {
  onSelectSession: (sessionId: string) => void
  onBackToChat: () => void
}

export function ChatHistory({ onSelectSession, onBackToChat }: ChatHistoryProps) {
  const [sessions, setSessions] = useState<any[]>([])
  const [, setLoading] = useState(true)
  const { isDemoMode } = useAuth()

  useEffect(() => {
    loadSessions()
  }, [])

  const loadSessions = async () => {
    if (isDemoMode) {
      // Use demo mode sessions
      const demoSessions = [
        {
          id: '1',
          title: 'Creating my first budget',
          lastMessage: 'How do I track my expenses effectively?',
          messageCount: 12,
          createdAt: new Date('2024-01-15'),
          updatedAt: new Date('2024-01-15T14:30:00')
        },
        {
          id: '2',
          title: 'Debt payoff strategies',
          lastMessage: 'Should I pay off high interest debt first?',
          messageCount: 8,
          createdAt: new Date('2024-01-14'),
          updatedAt: new Date('2024-01-14T16:45:00')
        },
        {
          id: '3',
          title: 'Investment planning',
          lastMessage: 'What percentage should I invest in stocks?',
          messageCount: 15,
          createdAt: new Date('2024-01-13'),
          updatedAt: new Date('2024-01-13T10:20:00')
        },
        {
          id: '4',
          title: 'Emergency fund advice',
          lastMessage: 'How much should I save for emergencies?',
          messageCount: 6,
          createdAt: new Date('2024-01-12'),
          updatedAt: new Date('2024-01-12T09:15:00')
        }
      ]
      setSessions(demoSessions)
    } else {
      try {
        const response = await apiClient.getSessions()
        if (response.success && response.data) {
          const apiSessions = response.data.sessions.map((session: any) => ({
            id: session.id,
            title: session.title,
            lastMessage: 'Last message...', // You might want to get the last message
            messageCount: session.message_count,
            createdAt: new Date(session.created_at),
            updatedAt: new Date(session.updated_at)
          }))
          setSessions(apiSessions)
        }
      } catch (error) {
        console.error('Error loading sessions:', error)
      }
    }
    setLoading(false)
  }

  const handleDeleteSession = async (sessionId: string) => {
    if (isDemoMode) {
      // Demo mode - just remove from local state
      setSessions(prev => prev.filter(s => s.id !== sessionId))
    } else {
      try {
        await apiClient.deleteSession(sessionId)
        setSessions(prev => prev.filter(s => s.id !== sessionId))
      } catch (error) {
        console.error('Error deleting session:', error)
      }
    }
  }

  const formatDate = (date: Date) => {
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    return date.toLocaleDateString()
  }

  return (
    <div className="flex-1 flex flex-col h-screen">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="border-b border-border bg-accent/20 px-6 py-4"
      >
        <div className="flex items-center space-x-4">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onBackToChat}
            className="p-2 hover:bg-accent/50 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </motion.button>
          <div>
            <h1 className="text-xl font-semibold">Chat History</h1>
            <p className="text-sm text-muted-foreground">
              Your previous conversations with BudgetBot
            </p>
          </div>
        </div>
      </motion.div>

      {/* Sessions List */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto">
          {sessions.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-12"
            >
              <MessageCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No chat history yet</h3>
              <p className="text-muted-foreground mb-6">
                Start a conversation with BudgetBot to see your chat history here.
              </p>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onBackToChat}
                className="btn-primary"
              >
                Start New Chat
              </motion.button>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {sessions.map((session, index) => (
                <motion.div
                  key={session.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  whileHover={{ scale: 1.02 }}
                  className="card hover:shadow-glow cursor-pointer group"
                  onClick={() => onSelectSession(session.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <MessageCircle className="w-5 h-5 text-primary" />
                        <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                          {session.title}
                        </h3>
                      </div>
                      
                      <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
                        {session.lastMessage}
                      </p>
                      
                      <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                        <div className="flex items-center space-x-1">
                          <Calendar className="w-3 h-3" />
                          <span>{formatDate(session.updatedAt)}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <MessageCircle className="w-3 h-3" />
                          <span>{session.messageCount} messages</span>
                        </div>
                      </div>
                    </div>
                    
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteSession(session.id)
                      }}
                      className="opacity-0 group-hover:opacity-100 p-2 hover:bg-red-500/10 rounded-lg transition-all"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
