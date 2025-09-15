import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Settings as SettingsIcon, Palette, Bell, Shield, HelpCircle } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

interface SettingsProps {
  onBackToChat: () => void
}

interface ToggleItem {
  id: string
  label: string
  description: string
  type: 'toggle'
  value: boolean
  onChange: (value: boolean) => void
}

interface ActionItem {
  id: string
  label: string
  description: string
  type: 'action' | 'link'
  action: () => void
}

type SettingsItem = ToggleItem | ActionItem

export function Settings({ onBackToChat }: SettingsProps) {
  const { profile, isDemoMode } = useAuth()
  const [notifications, setNotifications] = useState(true)
  const [darkMode, setDarkMode] = useState(true)
  const [autoSave, setAutoSave] = useState(true)

  const settingsSections = [
    {
      id: 'appearance',
      title: 'Appearance',
      icon: Palette,
      items: [
        {
          id: 'darkMode',
          label: 'Dark Mode',
          description: 'Use dark theme for better eye comfort',
          type: 'toggle' as const,
          value: darkMode,
          onChange: setDarkMode
        },
        {
          id: 'animations',
          label: 'Animations',
          description: 'Enable smooth transitions and animations',
          type: 'toggle' as const,
          value: true,
          onChange: () => {}
        }
      ] as SettingsItem[]
    },
    {
      id: 'notifications',
      title: 'Notifications',
      icon: Bell,
      items: [
        {
          id: 'pushNotifications',
          label: 'Push Notifications',
          description: 'Receive notifications for important updates',
          type: 'toggle' as const,
          value: notifications,
          onChange: setNotifications
        },
        {
          id: 'emailUpdates',
          label: 'Email Updates',
          description: 'Get weekly budgeting tips via email',
          type: 'toggle' as const,
          value: false,
          onChange: () => {}
        }
      ] as SettingsItem[]
    },
    {
      id: 'privacy',
      title: 'Privacy & Security',
      icon: Shield,
      items: [
        {
          id: 'dataCollection',
          label: 'Data Collection',
          description: 'Allow anonymous usage data to improve the app',
          type: 'toggle' as const,
          value: true,
          onChange: () => {}
        },
        {
          id: 'autoSave',
          label: 'Auto-save Conversations',
          description: 'Automatically save chat sessions',
          type: 'toggle' as const,
          value: autoSave,
          onChange: setAutoSave
        }
      ] as SettingsItem[]
    },
    {
      id: 'help',
      title: 'Help & Support',
      icon: HelpCircle,
      items: [
        {
          id: 'helpCenter',
          label: 'Help Center',
          description: 'Browse our knowledge base',
          type: 'link' as const,
          action: () => window.open('https://help.budgetbot.com', '_blank')
        },
        {
          id: 'contactSupport',
          label: 'Contact Support',
          description: 'Get help from our support team',
          type: 'link' as const,
          action: () => window.open('mailto:support@budgetbot.com')
        }
      ] as SettingsItem[]
    }
  ]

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
            <h1 className="text-xl font-semibold">Settings</h1>
            <p className="text-sm text-muted-foreground">
              Customize your BudgetBot experience
            </p>
          </div>
        </div>
      </motion.div>

      {/* Settings Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Demo Mode Notice */}
          {isDemoMode && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="card border-primary/20 bg-primary/5"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-primary/20 rounded-lg flex items-center justify-center">
                  <SettingsIcon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-primary">Demo Mode</h3>
                  <p className="text-sm text-muted-foreground">
                    You're currently using demo mode. Some settings may not persist.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Settings Sections */}
          {settingsSections.map((section, sectionIndex) => (
            <motion.div
              key={section.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: sectionIndex * 0.1 }}
              className="card"
            >
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-accent/50 rounded-lg flex items-center justify-center">
                  <section.icon className="w-4 h-4 text-primary" />
                </div>
                <h2 className="text-lg font-semibold">{section.title}</h2>
              </div>

              <div className="space-y-4">
                {section.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between py-2">
                    <div className="flex-1">
                      <h3 className="font-medium">{item.label}</h3>
                      <p className="text-sm text-muted-foreground">{item.description}</p>
                    </div>
                    
                    {item.type === 'toggle' ? (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => item.onChange(!item.value)}
                        className={`w-12 h-6 rounded-full transition-colors ${
                          item.value ? 'bg-primary' : 'bg-muted'
                        }`}
                      >
                        <motion.div
                          animate={{ x: item.value ? 24 : 0 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                          className="w-5 h-5 bg-white rounded-full shadow-md"
                        />
                      </motion.button>
                    ) : (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={item.action}
                        className="px-4 py-2 bg-accent/50 hover:bg-accent border border-border rounded-lg text-sm transition-colors"
                      >
                        Open
                      </motion.button>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          ))}

          {/* Account Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="card"
          >
            <h2 className="text-lg font-semibold mb-4">Account Information</h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2">
                <span className="text-muted-foreground">Email</span>
                <span className="font-medium">{profile?.email || 'demo@example.com'}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-muted-foreground">Plan</span>
                <span className="font-medium capitalize">{profile?.subscription_plan || 'demo'}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-muted-foreground">Member since</span>
                <span className="font-medium">
                  {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : 'Demo mode'}
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}



