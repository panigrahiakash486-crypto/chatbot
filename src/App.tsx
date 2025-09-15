import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { AuthGuard } from './components/AuthGuard'
import { AuthPage } from './pages/AuthPage'
import { Dashboard } from './pages/Dashboard'

function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-background">
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route 
            path="/*" 
            element={
              <AuthGuard>
                <Dashboard />
              </AuthGuard>
            } 
          />
        </Routes>
      </div>
    </AuthProvider>
  )
}

export default App

