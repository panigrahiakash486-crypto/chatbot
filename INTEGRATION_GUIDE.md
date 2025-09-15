# BudgetBot - Complete Full-Stack Integration Guide

This guide will help you connect your React frontend with the Node.js backend to create a fully functional BudgetBot application.

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Frontend │    │  Node.js Backend │    │   Supabase DB   │
│                 │    │                 │    │                 │
│ • Authentication│◄──►│ • REST API      │◄──►│ • User Profiles │
│ • Chat Interface│    │ • JWT Auth      │    │ • Chat Sessions │
│ • Subscription  │    │ • AI Integration│    │ • Messages      │
│ • Dark Theme    │    │ • Stripe Payments│   │ • Usage Stats   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Demo Mode     │    │   OpenAI API    │    │   Stripe API    │
│ (localStorage)  │    │ (GPT-3.5-turbo)│    │ (Payments)     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🚀 Quick Setup

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Set up environment variables
cp env.example .env
# Edit .env with your credentials

# Start development server
npm run dev
```

### 2. Frontend Setup

```bash
# Navigate to frontend directory (root)
cd ..

# Install dependencies
npm install

# Set up environment variables
cp env.example .env.local
# Edit .env.local with your backend URL

# Start development server
npm run dev
```

### 3. Database Setup

1. Create a Supabase project
2. Run the SQL schema from `backend/database/schema.sql`
3. Update environment variables with Supabase credentials

## 🔧 Environment Configuration

### Frontend (.env.local)
```env
VITE_API_URL=http://localhost:5000
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### Backend (.env)
```env
PORT=5000
NODE_ENV=development
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
JWT_SECRET=your-super-secret-jwt-key
OPENAI_API_KEY=your-openai-api-key
STRIPE_SECRET_KEY=sk_test_your-stripe-secret-key
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret
CORS_ORIGIN=http://localhost:3000
```

## 🔄 API Integration

### Update Frontend to Use Backend API

#### 1. Update Supabase Client (Frontend)

```typescript
// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Add API client for backend communication
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export const apiClient = {
  async request(endpoint: string, options: RequestInit = {}) {
    const token = localStorage.getItem('auth_token')
    
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    })

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`)
    }

    return response.json()
  },

  // Auth endpoints
  async login(email: string, password: string) {
    return this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },

  async register(email: string, password: string, name: string) {
    return this.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    })
  },

  // Chat endpoints
  async createSession(title: string) {
    return this.request('/api/chat/sessions', {
      method: 'POST',
      body: JSON.stringify({ title }),
    })
  },

  async sendMessage(sessionId: string, message: string) {
    return this.request(`/api/chat/sessions/${sessionId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    })
  },

  async getSessions() {
    return this.request('/api/chat/sessions')
  },

  // Subscription endpoints
  async getPlans() {
    return this.request('/api/subscription/plans')
  },

  async createCheckout(planId: string, successUrl: string, cancelUrl: string) {
    return this.request('/api/subscription/create-checkout', {
      method: 'POST',
      body: JSON.stringify({ plan_id: planId, success_url: successUrl, cancel_url: cancelUrl }),
    })
  },
}
```

#### 2. Update Auth Context

```typescript
// src/contexts/AuthContext.tsx
import { apiClient } from '../lib/supabase'

// Update signIn method
const signIn = async (email: string, password: string) => {
  try {
    const response = await apiClient.login(email, password)
    
    if (response.success) {
      // Store token
      localStorage.setItem('auth_token', response.data.token)
      
      // Update user state
      setUser(response.data.user)
      setProfile(response.data.user)
      
      return { error: null }
    } else {
      return { error: new Error(response.message) }
    }
  } catch (error) {
    return { error }
  }
}

// Update signUp method
const signUp = async (email: string, password: string, name: string) => {
  try {
    const response = await apiClient.register(email, password, name)
    
    if (response.success) {
      localStorage.setItem('auth_token', response.data.token)
      setUser(response.data.user)
      setProfile(response.data.user)
      return { error: null }
    } else {
      return { error: new Error(response.message) }
    }
  } catch (error) {
    return { error }
  }
}
```

#### 3. Update Chat Hook

```typescript
// src/hooks/useChat.ts
import { apiClient } from '../lib/supabase'

export function useChat(sessionId: string | null) {
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const { user, isDemoMode } = useAuth()

  const sendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      content: content.trim(),
      role: 'user',
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setIsLoading(true)

    try {
      if (isDemoMode) {
        // Use demo mode logic
        setTimeout(() => {
          const aiResponse: Message = {
            id: (Date.now() + 1).toString(),
            content: getBudgetingResponse(content),
            role: 'assistant',
            timestamp: new Date()
          }
          setMessages(prev => [...prev, aiResponse])
          setIsLoading(false)
        }, 1000)
      } else {
        // Use backend API
        const response = await apiClient.sendMessage(sessionId!, content)
        
        const aiMessage: Message = {
          id: response.data.ai_message.id,
          content: response.data.ai_message.content,
          role: 'assistant',
          timestamp: new Date(response.data.ai_message.created_at)
        }
        
        setMessages(prev => [...prev, aiMessage])
        setIsLoading(false)
      }
    } catch (error) {
      console.error('Error sending message:', error)
      setIsLoading(false)
    }
  }

  // ... rest of the hook
}
```

## 🔐 Authentication Flow

### 1. User Registration
```
Frontend → Backend → Supabase Auth → Database
    ↓         ↓           ↓            ↓
   Form → API Call → Create User → Store Profile
```

### 2. User Login
```
Frontend → Backend → Supabase Auth → JWT Token
    ↓         ↓           ↓            ↓
   Form → API Call → Verify Creds → Return Token
```

### 3. Protected Routes
```
Frontend → Backend → JWT Verification → API Response
    ↓         ↓           ↓                ↓
  Request → Middleware → Validate Token → Process Request
```

## 💬 Chat Integration

### 1. Session Management
- Create sessions via backend API
- Store session metadata in database
- Track usage limits per subscription plan

### 2. Message Flow
```
User Input → Frontend → Backend → OpenAI → Database
     ↓          ↓         ↓         ↓         ↓
   Message → API Call → Process → AI Response → Store
```

### 3. Real-time Updates
- Messages stored in database
- Session history persisted
- Usage statistics tracked

## 💳 Subscription Integration

### 1. Plan Management
- Plans stored in database
- Stripe integration for payments
- Webhook handling for status updates

### 2. Payment Flow
```
Frontend → Backend → Stripe → Webhook → Database
    ↓         ↓         ↓        ↓         ↓
  Checkout → Create → Process → Update → Sync Status
```

### 3. Usage Enforcement
- Session limits per plan
- Message limits per session
- Real-time usage tracking

## 🚀 Deployment Strategy

### 1. Backend Deployment
```bash
# Using Vercel
vercel --prod

# Using Docker
docker build -t budgetbot-backend .
docker run -d -p 5000:5000 budgetbot-backend
```

### 2. Frontend Deployment
```bash
# Build for production
npm run build

# Deploy to Vercel/Netlify
vercel --prod
```

### 3. Environment Variables
Update production environment variables:
- Backend: Set `CORS_ORIGIN` to your frontend domain
- Frontend: Set `VITE_API_URL` to your backend domain

## 🔧 Development Workflow

### 1. Local Development
```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend
cd ..
npm run dev
```

### 2. Testing Integration
```bash
# Test backend health
curl http://localhost:5000/health

# Test frontend
open http://localhost:3000
```

### 3. Database Management
- Use Supabase dashboard for data management
- Run migrations via SQL editor
- Monitor usage and performance

## 🐛 Troubleshooting

### Common Issues

1. **CORS Errors**
   - Update `CORS_ORIGIN` in backend
   - Check frontend API URL configuration

2. **Authentication Failures**
   - Verify JWT secret configuration
   - Check token storage in frontend

3. **Database Connection Issues**
   - Verify Supabase credentials
   - Check RLS policies

4. **Payment Processing**
   - Verify Stripe credentials
   - Check webhook configuration

### Debug Mode
```env
# Backend
LOG_LEVEL=debug
NODE_ENV=development

# Frontend
VITE_DEBUG=true
```

## 📊 Monitoring

### 1. Backend Monitoring
- Health check endpoint
- Error logging
- Performance metrics

### 2. Frontend Monitoring
- Error boundaries
- User analytics
- Performance tracking

### 3. Database Monitoring
- Supabase dashboard
- Query performance
- Usage statistics

## 🔄 Updates & Maintenance

### 1. Backend Updates
- Deploy new versions
- Update environment variables
- Monitor logs

### 2. Frontend Updates
- Deploy new builds
- Update API endpoints
- Test integration

### 3. Database Updates
- Run migrations
- Update RLS policies
- Monitor performance

## 🎯 Next Steps

1. **Deploy to Production**
   - Set up production environment
   - Configure domain names
   - Set up monitoring

2. **Add Features**
   - Real-time chat updates
   - Advanced analytics
   - Mobile app integration

3. **Scale Infrastructure**
   - Load balancing
   - Database optimization
   - CDN integration

## 📚 Additional Resources

- [Backend API Documentation](./backend/README.md)
- [Frontend Documentation](./README.md)
- [Deployment Guide](./backend/DEPLOYMENT.md)
- [Database Schema](./backend/database/schema.sql)

---

This integration guide provides everything you need to connect your React frontend with the Node.js backend for a fully functional BudgetBot application! 🚀



