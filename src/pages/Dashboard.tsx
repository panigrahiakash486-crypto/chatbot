import { useState } from 'react'
import { motion } from 'framer-motion'
import { Sidebar } from '../components/Sidebar'
import { ChatArea } from '../components/ChatArea'
import { ChatHistory } from '../components/ChatHistory'
import { Settings } from '../components/Settings'
import { Profile } from '../components/Profile'
import { SubscriptionPlans } from '../components/SubscriptionPlans'
import { useAuth } from '../contexts/AuthContext'

type View = 'chat' | 'history' | 'settings' | 'profile' | 'plans'

export function Dashboard() {
  const [currentView, setCurrentView] = useState<View>('chat')
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null)
  const { isDemoMode } = useAuth()

  const renderView = () => {
    switch (currentView) {
      case 'chat':
        return <ChatArea sessionId={currentSessionId} onSessionChange={setCurrentSessionId} />
      case 'history':
        return <ChatHistory onSelectSession={setCurrentSessionId} onBackToChat={() => setCurrentView('chat')} />
      case 'settings':
        return <Settings onBackToChat={() => setCurrentView('chat')} />
      case 'profile':
        return <Profile onBackToChat={() => setCurrentView('chat')} />
      case 'plans':
        return <SubscriptionPlans onBackToChat={() => setCurrentView('chat')} />
      default:
        return <ChatArea sessionId={currentSessionId} onSessionChange={setCurrentSessionId} />
    }
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <Sidebar 
        currentView={currentView} 
        onViewChange={setCurrentView}
        isDemoMode={isDemoMode}
      />
      
      {/* Main Content */}
      <motion.div
        key={currentView}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        transition={{ duration: 0.3 }}
        className="flex-1 flex flex-col"
      >
        {renderView()}
      </motion.div>
    </div>
  )
}
