# BudgetBot - AI Budgeting Assistant

A comprehensive budgeting chatbot web application with a dark cinematic theme featuring sophisticated user interface and complete authentication system.

## Features

### 🎨 Dark Cinematic Theme
- Dark background (#0f0f0f) with subtle gradient overlays
- Teal (#00ffd5) and soft orange (#ff7b54) accent colors
- Inter/Poppins typography with custom font sizing
- Neumorphic shadows, subtle glows, and smooth micro-animations
- Minimalistic, modern design with premium feel

### 🔐 Complete Authentication System
- User registration and login with Supabase integration
- User profiles with subscription plan management
- Demo mode fallback with localStorage persistence
- Session management with persistent login

### 💬 AI Budgeting Assistant
- Specialized responses for budget, savings, debt, investment, and expense queries
- Gradient message bubbles with neumorphic shadows
- Chat sessions with unlimited access for paid users
- Chat history with timestamps and session management

### 📊 Subscription Tiers
- **Free**: 5 sessions, basic features
- **Pro**: Unlimited sessions, advanced AI, chat history
- **Premium**: Everything in Pro + investment advice, analytics, 1-on-1 consultation

### 🎯 Advanced Features
- Settings panel with theme preferences
- Real-time typing indicators and loading states
- Responsive animations with Motion/React
- Error handling with graceful fallbacks
- Subscription management with visual plan cards

## Tech Stack

- **Frontend**: React 18 with TypeScript
- **Styling**: Tailwind CSS v3 with custom animations
- **Animations**: Framer Motion
- **Backend**: Supabase with Edge Functions
- **Authentication**: Supabase Auth
- **State Management**: React Context
- **Icons**: Lucide React

## Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Supabase account (for production)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd budgeting-chatbot
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env.local
   ```
   
   Update `.env.local` with your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

4. **Set up Supabase (Optional)**
   
   If you want to use the full authentication system:
   
   a. Create a new Supabase project
   b. Run the following SQL to create the required tables:
   
   ```sql
   -- Create profiles table
   CREATE TABLE profiles (
     id UUID REFERENCES auth.users(id) PRIMARY KEY,
     email TEXT NOT NULL,
     name TEXT NOT NULL,
     subscription_plan TEXT DEFAULT 'free' CHECK (subscription_plan IN ('free', 'pro', 'premium')),
     created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
     updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
   );

   -- Create chat_sessions table
   CREATE TABLE chat_sessions (
     id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
     user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
     title TEXT NOT NULL,
     created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
     updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
   );

   -- Create messages table
   CREATE TABLE messages (
     id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
     session_id UUID REFERENCES chat_sessions(id) ON DELETE CASCADE,
     content TEXT NOT NULL,
     role TEXT CHECK (role IN ('user', 'assistant')),
     created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
   );

   -- Enable Row Level Security
   ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
   ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
   ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

   -- Create policies
   CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
   CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
   CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

   CREATE POLICY "Users can view own sessions" ON chat_sessions FOR SELECT USING (auth.uid() = user_id);
   CREATE POLICY "Users can insert own sessions" ON chat_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
   CREATE POLICY "Users can update own sessions" ON chat_sessions FOR UPDATE USING (auth.uid() = user_id);
   CREATE POLICY "Users can delete own sessions" ON chat_sessions FOR DELETE USING (auth.uid() = user_id);

   CREATE POLICY "Users can view own messages" ON messages FOR SELECT USING (
     session_id IN (SELECT id FROM chat_sessions WHERE user_id = auth.uid())
   );
   CREATE POLICY "Users can insert own messages" ON messages FOR INSERT WITH CHECK (
     session_id IN (SELECT id FROM chat_sessions WHERE user_id = auth.uid())
   );
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   Navigate to `http://localhost:3000`

## Demo Mode

The application includes a demo mode that works without Supabase setup:

- Click "Try Demo Mode" on the authentication page
- All features work with localStorage persistence
- Perfect for testing and demonstration purposes
- Data persists between browser sessions

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── AuthGuard.tsx   # Authentication wrapper
│   ├── ChatArea.tsx    # Main chat interface
│   ├── MessageBubble.tsx # Individual message component
│   ├── Sidebar.tsx     # Navigation sidebar
│   ├── LoginForm.tsx   # User login form
│   ├── RegisterForm.tsx # User registration form
│   ├── Settings.tsx    # Settings panel
│   ├── Profile.tsx     # User profile management
│   ├── SubscriptionPlans.tsx # Plan management
│   └── ChatHistory.tsx  # Chat session history
├── contexts/           # React context providers
│   └── AuthContext.tsx # Authentication context
├── hooks/             # Custom React hooks
│   ├── useChat.ts     # Chat functionality
│   └── useDemoMode.ts # Demo mode management
├── lib/               # Utility libraries
│   └── supabase.ts    # Supabase client configuration
├── pages/             # Page components
│   ├── AuthPage.tsx   # Authentication page
│   └── Dashboard.tsx  # Main dashboard
├── App.tsx            # Main app component
├── main.tsx           # Application entry point
└── index.css          # Global styles and Tailwind
```

## Key Features Explained

### AI Budgeting Assistant
The chatbot provides specialized responses for:
- Budget creation and management
- Savings strategies and emergency funds
- Debt payoff methods (avalanche vs snowball)
- Investment basics and portfolio advice
- Expense tracking and optimization
- Financial planning and goal setting

### Subscription System
- **Free Plan**: 5 chat sessions, basic features
- **Pro Plan**: Unlimited sessions, advanced AI, chat history
- **Premium Plan**: Everything + investment advice, analytics, consultations

### Demo Mode
- Works without server connection
- Uses localStorage for persistence
- Full feature access for demonstration
- Perfect for testing and showcasing

## Customization

### Theme Colors
Update `tailwind.config.js` to customize the color scheme:

```javascript
colors: {
  background: '#0f0f0f',      // Main background
  primary: '#00ffd5',         // Teal accent
  secondary: '#ff7b54',      // Orange accent
  // ... other colors
}
```

### AI Responses
Modify `src/hooks/useChat.ts` to customize the AI responses and add new topics.

### Subscription Plans
Update `src/components/SubscriptionPlans.tsx` to modify pricing and features.

## Deployment

### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Netlify
1. Build the project: `npm run build`
2. Deploy the `dist` folder to Netlify
3. Add environment variables in Netlify dashboard

### Other Platforms
The app is a standard Vite React application and can be deployed to any static hosting service.

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -m 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Create an issue on GitHub
- Contact: support@budgetbot.com
- Documentation: [help.budgetbot.com](https://help.budgetbot.com)

---

Built with ❤️ using React, TypeScript, and Tailwind CSS



