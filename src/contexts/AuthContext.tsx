import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { apiClient } from '../lib/supabase'

export interface Profile {
  id: string
  email: string
  name: string
  subscription_plan: 'free' | 'pro' | 'premium'
  created_at: string
  updated_at: string
}

interface AuthContextType {
  user: User | null
  profile: Profile | null
  session: Session | null
  loading: boolean
  signUp: (email: string, password: string, name: string) => Promise<{ error: any }>
  signIn: (email: string, password: string) => Promise<{ error: any }>
  signOut: () => Promise<void>
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: any }>
  isDemoMode: boolean
  enableDemoMode: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [session] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [isDemoMode, setIsDemoMode] = useState(false)

  useEffect(() => {
    // Check for demo mode in localStorage
    const demoMode = localStorage.getItem('demoMode') === 'true'
    if (demoMode) {
      setIsDemoMode(true)
      setLoading(false)
      return
    }

    // Check for existing auth token
    const token = localStorage.getItem('auth_token')
    if (token) {
      // Verify token and get user data
      apiClient.getCurrentUser()
        .then(response => {
          if (response.success && response.data) {
            const userData = response.data
            setUser({
              id: userData.id,
              email: userData.email,
              user_metadata: { name: userData.name },
              app_metadata: {},
              aud: 'authenticated',
              created_at: userData.created_at
            } as User)
            setProfile({
              id: userData.id,
              email: userData.email,
              name: userData.name,
              subscription_plan: userData.subscription_plan,
              created_at: userData.created_at,
              updated_at: userData.updated_at
            })
          } else {
            // Token is invalid, clear it
            localStorage.removeItem('auth_token')
          }
        })
        .catch(error => {
          console.error('Token verification failed:', error)
          localStorage.removeItem('auth_token')
        })
        .finally(() => {
          setLoading(false)
        })
    } else {
      setLoading(false)
    }
  }, [])


  const signUp = async (email: string, password: string, name: string) => {
    try {
      const response = await apiClient.register(email, password, name)
      
      if (response.success && response.data) {
        const userData = response.data.user
        setUser({
          id: userData.id,
          email: userData.email,
          user_metadata: { name: userData.name },
          app_metadata: {},
          aud: 'authenticated',
          created_at: userData.created_at
        } as User)
        setProfile({
          id: userData.id,
          email: userData.email,
          name: userData.name,
          subscription_plan: userData.subscription_plan,
          created_at: userData.created_at,
          updated_at: userData.created_at
        })
        return { error: null }
      } else {
        return { error: new Error(response.message || 'Registration failed') }
      }
    } catch (error: any) {
      return { error }
    }
  }

  const signIn = async (email: string, password: string) => {
    try {
      const response = await apiClient.login(email, password)
      
      if (response.success && response.data) {
        const userData = response.data.user
        setUser({
          id: userData.id,
          email: userData.email,
          user_metadata: { name: userData.name },
          app_metadata: {},
          aud: 'authenticated',
          created_at: userData.created_at
        } as User)
        setProfile({
          id: userData.id,
          email: userData.email,
          name: userData.name,
          subscription_plan: userData.subscription_plan,
          created_at: userData.created_at,
          updated_at: userData.created_at
        })
        return { error: null }
      } else {
        return { error: new Error(response.message || 'Login failed') }
      }
    } catch (error: any) {
      return { error }
    }
  }

  const signOut = async () => {
    try {
      await apiClient.logout()
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setUser(null)
      setProfile(null)
      setIsDemoMode(false)
      localStorage.removeItem('demoMode')
      localStorage.removeItem('auth_token')
    }
  }

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) return { error: 'No user logged in' }

    try {
      const response = await apiClient.updateProfile(updates)
      
      if (response.success && response.data) {
        setProfile(prev => prev ? { ...prev, ...response.data } : null)
        return { error: null }
      } else {
        return { error: new Error(response.message || 'Update failed') }
      }
    } catch (error: any) {
      return { error }
    }
  }

  const enableDemoMode = () => {
    setIsDemoMode(true)
    localStorage.setItem('demoMode', 'true')
    setLoading(false)
  }

  const value = {
    user,
    profile,
    session,
    loading,
    signUp,
    signIn,
    signOut,
    updateProfile,
    isDemoMode,
    enableDemoMode
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
