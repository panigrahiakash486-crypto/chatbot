import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, User, Mail, Edit3, Save, X, Crown } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

interface ProfileProps {
  onBackToChat: () => void
}

export function Profile({ onBackToChat }: ProfileProps) {
  const { profile, updateProfile, isDemoMode } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [name, setName] = useState(profile?.name || '')
  const [email, setEmail] = useState(profile?.email || '')
  const [loading, setLoading] = useState(false)

  const handleSave = async () => {
    if (!profile) return
    
    setLoading(true)
    try {
      await updateProfile({ name, email })
      setIsEditing(false)
    } catch (error) {
      console.error('Error updating profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setName(profile?.name || '')
    setEmail(profile?.email || '')
    setIsEditing(false)
  }

  const getPlanIcon = (plan: string) => {
    switch (plan) {
      case 'free': return '🆓'
      case 'pro': return '⭐'
      case 'premium': return '👑'
      default: return '🆓'
    }
  }

  const getPlanColor = (plan: string) => {
    switch (plan) {
      case 'free': return 'text-muted-foreground'
      case 'pro': return 'text-primary'
      case 'premium': return 'text-secondary'
      default: return 'text-muted-foreground'
    }
  }

  const stats = [
    {
      label: 'Chat Sessions',
      value: isDemoMode ? '∞' : '12',
      icon: '💬'
    },
    {
      label: 'Messages Sent',
      value: isDemoMode ? '∞' : '156',
      icon: '📝'
    },
    {
      label: 'Days Active',
      value: isDemoMode ? '∞' : '7',
      icon: '📅'
    },
    {
      label: 'Budget Plans Created',
      value: isDemoMode ? '∞' : '3',
      icon: '📊'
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
            <h1 className="text-xl font-semibold">Profile</h1>
            <p className="text-sm text-muted-foreground">
              Manage your account information
            </p>
          </div>
        </div>
      </motion.div>

      {/* Profile Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Profile Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card text-center"
          >
            <div className="relative inline-block mb-4">
              <div className="w-24 h-24 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-full flex items-center justify-center border-4 border-border">
                <User className="w-12 h-12 text-foreground" />
              </div>
              
              {/* Plan Badge */}
              <div className={`absolute -bottom-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center text-lg ${getPlanColor(profile?.subscription_plan || 'free')}`}>
                {getPlanIcon(profile?.subscription_plan || 'free')}
              </div>
            </div>

            <h2 className="text-2xl font-bold mb-2">{profile?.name || 'Demo User'}</h2>
            <p className="text-muted-foreground mb-4">{profile?.email || 'demo@example.com'}</p>
            
            <div className="flex items-center justify-center space-x-2">
              <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${getPlanColor(profile?.subscription_plan || 'free')} bg-accent/50`}>
                {profile?.subscription_plan || 'demo'} plan
              </span>
              {isDemoMode && (
                <span className="px-3 py-1 rounded-full text-sm font-medium text-primary bg-primary/10 border border-primary/20">
                  DEMO MODE
                </span>
              )}
            </div>
          </motion.div>

          {/* Profile Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold">Personal Information</h3>
              {!isEditing ? (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsEditing(true)}
                  className="flex items-center space-x-2 px-3 py-2 bg-accent/50 hover:bg-accent border border-border rounded-lg transition-colors"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Edit</span>
                </motion.button>
              ) : (
                <div className="flex items-center space-x-2">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleCancel}
                    className="p-2 hover:bg-red-500/10 rounded-lg transition-colors"
                  >
                    <X className="w-4 h-4 text-red-400" />
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleSave}
                    disabled={loading}
                    className="p-2 hover:bg-green-500/10 rounded-lg transition-colors"
                  >
                    <Save className="w-4 h-4 text-green-400" />
                  </motion.button>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Full Name</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input-field"
                    placeholder="Enter your full name"
                  />
                ) : (
                  <div className="p-3 bg-input border border-border rounded-xl">
                    {profile?.name || 'Demo User'}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Email Address</label>
                {isEditing ? (
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field"
                    placeholder="Enter your email"
                  />
                ) : (
                  <div className="p-3 bg-input border border-border rounded-xl">
                    {profile?.email || 'demo@example.com'}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Subscription Plan</label>
                <div className="p-3 bg-input border border-border rounded-xl flex items-center justify-between">
                  <span className="capitalize">{profile?.subscription_plan || 'demo'}</span>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="text-primary hover:text-primary/80 transition-colors"
                  >
                    Upgrade Plan
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Statistics */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card"
          >
            <h3 className="text-lg font-semibold mb-6">Your Statistics</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {stats.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                  className="text-center p-4 bg-accent/30 rounded-xl"
                >
                  <div className="text-2xl mb-2">{stat.icon}</div>
                  <div className="text-2xl font-bold mb-1">{stat.value}</div>
                  <div className="text-sm text-muted-foreground">{stat.label}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Account Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="card"
          >
            <h3 className="text-lg font-semibold mb-4">Account Actions</h3>
            <div className="space-y-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full p-3 bg-accent/50 hover:bg-accent border border-border rounded-xl transition-colors text-left"
              >
                <div className="flex items-center space-x-3">
                  <Mail className="w-5 h-5 text-primary" />
                  <div>
                    <div className="font-medium">Export Data</div>
                    <div className="text-sm text-muted-foreground">Download your chat history and data</div>
                  </div>
                </div>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full p-3 bg-accent/50 hover:bg-accent border border-border rounded-xl transition-colors text-left"
              >
                <div className="flex items-center space-x-3">
                  <Crown className="w-5 h-5 text-secondary" />
                  <div>
                    <div className="font-medium">Upgrade Plan</div>
                    <div className="text-sm text-muted-foreground">Unlock premium features and unlimited sessions</div>
                  </div>
                </div>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full p-3 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-xl transition-colors text-left"
              >
                <div className="flex items-center space-x-3">
                  <X className="w-5 h-5 text-red-400" />
                  <div>
                    <div className="font-medium text-red-400">Delete Account</div>
                    <div className="text-sm text-red-400/70">Permanently delete your account and all data</div>
                  </div>
                </div>
              </motion.button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}



