import { useState, useEffect } from 'react'
import { Message } from '../components/MessageBubble'

interface ChatSession {
  id: string
  title: string
  messages: Message[]
  createdAt: Date
  updatedAt: Date
}

export function useDemoMode() {
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null)

  // Load sessions from localStorage on mount
  useEffect(() => {
    const savedSessions = localStorage.getItem('budgetbot-demo-sessions')
    if (savedSessions) {
      try {
        const parsedSessions = JSON.parse(savedSessions).map((session: any) => ({
          ...session,
          createdAt: new Date(session.createdAt),
          updatedAt: new Date(session.updatedAt),
          messages: session.messages.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp)
          }))
        }))
        setSessions(parsedSessions)
      } catch (error) {
        console.error('Error loading demo sessions:', error)
      }
    }
  }, [])

  // Save sessions to localStorage whenever sessions change
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem('budgetbot-demo-sessions', JSON.stringify(sessions))
    }
  }, [sessions])

  const createNewSession = (title: string) => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title,
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date()
    }
    
    setSessions(prev => [newSession, ...prev])
    setCurrentSessionId(newSession.id)
    return newSession.id
  }

  const addMessageToSession = (sessionId: string, message: Message) => {
    setSessions(prev => prev.map(session => {
      if (session.id === sessionId) {
        return {
          ...session,
          messages: [...session.messages, message],
          updatedAt: new Date()
        }
      }
      return session
    }))
  }

  const getSessionMessages = (sessionId: string | null): Message[] => {
    if (!sessionId) return []
    const session = sessions.find(s => s.id === sessionId)
    return session?.messages || []
  }

  const deleteSession = (sessionId: string) => {
    setSessions(prev => prev.filter(s => s.id !== sessionId))
    if (currentSessionId === sessionId) {
      setCurrentSessionId(null)
    }
  }

  const getSessionTitle = (firstMessage: string): string => {
    // Generate a title from the first message
    const words = firstMessage.split(' ').slice(0, 4)
    return words.join(' ') + (firstMessage.split(' ').length > 4 ? '...' : '')
  }

  return {
    sessions,
    currentSessionId,
    setCurrentSessionId,
    createNewSession,
    addMessageToSession,
    getSessionMessages,
    deleteSession,
    getSessionTitle
  }
}



