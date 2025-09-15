import { motion } from 'framer-motion'
import { MessageCircle, History, Settings, User, CreditCard, Plus } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

interface SidebarProps {
  currentView: 'chat' | 'history' | 'settings' | 'profile' | 'plans'
  onViewChange: (view: 'chat' | 'history' | 'settings' | 'profile' | 'plans') => void
  isDemoMode: boolean
}

export function Sidebar({ currentView, onViewChange, isDemoMode }: SidebarProps) {
  const { user, profile } = useAuth()

  const menuItems = [
    {
      id: 'chat' as const,
      label: 'New Chat',
      icon: Plus,
      description: 'Start a new conversation'
    },
    {
      id: 'history' as const,
      label: 'Chat History',
      icon: History,
      description: 'View past conversations'
    },
    {
      id: 'profile' as const,
      label: 'Profile',
      icon: User,
      description: 'Manage your account'
    },
    {
      id: 'settings' as const,
      label: 'Settings',
      icon: Settings,
      description: 'App preferences'
    },
    {
      id: 'plans' as const,
      label: 'Subscription',
      icon: CreditCard,
      description: 'Manage your plan'
    }
  ]

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="w-64 bg-card border-r border-border flex flex-col h-screen"
    >
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-primary to-secondary rounded-xl flex items-center justify-center">
            <MessageCircle className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold">BudgetBot</h1>
            <p className="text-xs text-muted-foreground">AI Assistant</p>
          </div>
        </div>
        
        {isDemoMode && (
          <div className="mt-4 px-3 py-2 bg-primary/10 border border-primary/20 rounded-lg">
            <span className="text-xs text-primary font-medium">DEMO MODE</span>
          </div>
        )}
      </div>

      {/* User Info */}
      {user && (
        <div className="p-4 border-b border-border">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-full flex items-center justify-center">
              <User className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {profile?.name || user.email}
              </p>
              <p className="text-xs text-muted-foreground capitalize">
                {profile?.subscription_plan || 'free'} plan
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon
          const isActive = currentView === item.id
          
          return (
            <motion.button
              key={item.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onViewChange(item.id)}
              className={`w-full flex items-center space-x-3 px-3 py-3 rounded-lg text-left transition-all duration-200 ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'hover:bg-accent/50 text-foreground'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-primary-foreground' : 'text-muted-foreground'}`} />
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${isActive ? 'text-primary-foreground' : 'text-foreground'}`}>
                  {item.label}
                </p>
                <p className={`text-xs ${isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                  {item.description}
                </p>
              </div>
            </motion.button>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-border">
        <div className="text-xs text-muted-foreground text-center">
          <p>BudgetBot v1.0.0</p>
          <p>Your AI budgeting companion</p>
        </div>
      </div>
    </motion.div>
  )
}
