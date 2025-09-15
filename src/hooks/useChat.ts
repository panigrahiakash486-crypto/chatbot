    import { useState, useEffect } from 'react'
import { Message } from '../components/MessageBubble'
import { useAuth } from '../contexts/AuthContext'
import { useDemoMode } from './useDemoMode'
import { apiClient } from '../lib/supabase'


export function useChat(sessionId: string | null) {
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const { isDemoMode } = useAuth()
  const demoMode = useDemoMode()

  // Load messages when sessionId changes
  useEffect(() => {
    if (isDemoMode) {
      const sessionMessages = demoMode.getSessionMessages(sessionId)
      setMessages(sessionMessages)
    } else if (sessionId) {
      // Load messages from backend API
      loadMessages(sessionId)
    } else {
      setMessages([])
    }
  }, [sessionId, isDemoMode])

  const loadMessages = async (sessionId: string) => {
    try {
      const response = await apiClient.getMessages(sessionId)
      if (response.success && response.data) {
        const apiMessages = response.data.messages.map((msg: any) => ({
          id: msg.id,
          content: msg.content,
          role: msg.role,
          timestamp: new Date(msg.created_at)
        }))
        setMessages(apiMessages)
      }
    } catch (error) {
      console.error('Error loading messages:', error)
      setMessages([])
    }
  }

  // AI Budgeting Assistant responses
  const getBudgetingResponse = (userMessage: string): string => {
    const message = userMessage.toLowerCase()
    
    // Budget creation
    if (message.includes('budget') && (message.includes('create') || message.includes('make'))) {
      return `Creating a budget is the foundation of financial success! Here's a simple approach:

**50/30/20 Rule:**
• 50% for needs (rent, groceries, utilities)
• 30% for wants (entertainment, dining out)
• 20% for savings and debt repayment

**Steps to create your budget:**
1. Track your income and expenses for a month
2. Categorize expenses into needs, wants, and savings
3. Set realistic spending limits for each category
4. Use budgeting apps or spreadsheets to track progress
5. Review and adjust monthly

Would you like me to help you calculate specific percentages based on your income?`
    }

    // Savings strategies
    if (message.includes('save') && (message.includes('money') || message.includes('retirement'))) {
      return `Great question! Here are proven savings strategies:

**Emergency Fund First:**
• Save 3-6 months of expenses
• Start with $1,000 if you're in debt
• Use high-yield savings accounts

**Retirement Savings:**
• Contribute to employer 401(k) match (free money!)
• Consider Roth IRA for tax-free growth
• Aim for 15% of income toward retirement

**Automated Savings:**
• Set up automatic transfers
• Use apps like Acorns or Digit
• Pay yourself first before other expenses

**Savings Goals:**
• Short-term: Vacation, emergency fund
• Medium-term: House down payment, car
• Long-term: Retirement, children's education

What specific savings goal are you working toward?`
    }

    // Debt management
    if (message.includes('debt') || message.includes('pay off')) {
      return `Debt can feel overwhelming, but there are effective strategies to tackle it:

**Debt Avalanche Method:**
• Pay minimums on all debts
• Put extra money toward highest interest rate debt
• Mathematically optimal approach

**Debt Snowball Method:**
• Pay minimums on all debts
• Put extra money toward smallest debt first
• Builds momentum and motivation

**Debt Consolidation:**
• Balance transfer credit cards (0% APR)
• Personal loans with lower interest rates
• Home equity loans (if you own a home)

**Prevention:**
• Build emergency fund to avoid new debt
• Use cash or debit for purchases
• Track spending to identify problem areas

What type of debt are you dealing with? I can help you create a specific payoff plan.`
    }

    // Investment basics
    if (message.includes('invest') || message.includes('stock') || message.includes('portfolio')) {
      return `Investing is key to building long-term wealth! Here's what you need to know:

**Start with the Basics:**
• Emergency fund first (3-6 months expenses)
• Pay off high-interest debt
• Contribute to retirement accounts

**Investment Options:**
• **Index Funds:** Low-cost, diversified, great for beginners
• **ETFs:** Trade like stocks, diversified like mutual funds
• **Target-Date Funds:** Automatically adjust risk as you age
• **Individual Stocks:** Higher risk, requires research

**Key Principles:**
• Start early (compound interest is powerful!)
• Diversify your investments
• Keep costs low (expense ratios matter)
• Stay invested long-term
• Don't try to time the market

**Risk Management:**
• Only invest money you won't need for 5+ years
• Don't put all eggs in one basket
• Consider your risk tolerance

Are you looking to start investing or optimize your current portfolio?`
    }

    // Expense tracking
    if (message.includes('expense') || message.includes('track') || message.includes('spending')) {
      return `Tracking expenses is crucial for financial awareness! Here's how to do it effectively:

**Methods to Track Expenses:**
• **Apps:** Mint, YNAB, Personal Capital, PocketGuard
• **Spreadsheets:** Google Sheets or Excel templates
• **Banking Apps:** Most banks offer spending categorization
• **Manual:** Receipts and expense logs

**Categories to Track:**
• Housing (rent/mortgage, utilities, insurance)
• Transportation (car payment, gas, maintenance)
• Food (groceries, dining out)
• Healthcare (insurance, medications, doctor visits)
• Entertainment (streaming, hobbies, subscriptions)
• Personal care (clothing, grooming, miscellaneous)

**Tips for Success:**
• Track daily for accuracy
• Review weekly to catch overspending
• Set spending alerts
• Use cash for discretionary spending
• Review and adjust categories monthly

**Common Pitfalls:**
• Not tracking small purchases
• Forgetting recurring subscriptions
• Not accounting for irregular expenses
• Giving up after a few weeks

What's your biggest expense category? I can help you find ways to optimize it.`
    }

    // General financial planning
    if (message.includes('financial') || message.includes('plan') || message.includes('money')) {
      return `Financial planning is about creating a roadmap for your money! Here's a comprehensive approach:

**Financial Planning Steps:**
1. **Assess Current Situation:** Income, expenses, assets, debts
2. **Set Clear Goals:** Short-term (1 year), medium-term (2-5 years), long-term (5+ years)
3. **Create Budget:** Track income and expenses
4. **Build Emergency Fund:** 3-6 months of expenses
5. **Pay Off High-Interest Debt:** Credit cards, personal loans
6. **Invest for Future:** Retirement, major purchases
7. **Protect Assets:** Insurance, estate planning

**Key Financial Ratios:**
• **Debt-to-Income:** Keep under 36%
• **Savings Rate:** Aim for 20% of income
• **Emergency Fund:** 3-6 months expenses
• **Retirement:** 15% of income (including employer match)

**Common Mistakes to Avoid:**
• Not having an emergency fund
• Living paycheck to paycheck
• Not investing for retirement early
• Carrying high-interest debt
• Not having adequate insurance

What's your biggest financial challenge right now? I can help you create a specific action plan.`
    }

    // Default response for unrecognized queries
    return `I'm here to help with all your budgeting and financial planning needs! 

I can assist you with:
• Creating and managing budgets
• Debt payoff strategies
• Savings and investment planning
• Expense tracking and optimization
• Financial goal setting
• Retirement planning
• Emergency fund strategies

Could you be more specific about what you'd like help with? For example:
- "How do I create a budget?"
- "What's the best way to pay off credit card debt?"
- "How much should I save for retirement?"
- "Help me track my expenses"

I'm ready to provide personalized financial advice! 💰`
  }

  const sendMessage = async (content: string) => {
    if (!content.trim()) return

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
          
          // Add messages to demo mode
          if (sessionId) {
            demoMode.addMessageToSession(sessionId, userMessage)
            demoMode.addMessageToSession(sessionId, aiResponse)
          }
          
          setIsLoading(false)
        }, 1000 + Math.random() * 2000)
      } else if (sessionId) {
        // Use backend API
        const response = await apiClient.sendMessage(sessionId, content)
        
        if (response.success && response.data) {
          const userMsg: Message = {
            id: response.data.user_message.id,
            content: response.data.user_message.content,
            role: response.data.user_message.role,
            timestamp: new Date(response.data.user_message.created_at)
          }
          
          const aiMsg: Message = {
            id: response.data.ai_message.id,
            content: response.data.ai_message.content,
            role: response.data.ai_message.role,
            timestamp: new Date(response.data.ai_message.created_at)
          }
          
          setMessages(prev => [...prev.slice(0, -1), userMsg, aiMsg])
        }
      } else {
        // No session ID, use OpenAI response
        try {
          const response = await apiClient.getOpenAIResponse(content)
          
          if (response.success && response.data) {
            const aiResponse: Message = {
              id: Date.now().toString(),
              content: response.data.content,
              role: 'assistant',
              timestamp: new Date()
            }
            
            setMessages(prev => [...prev, aiResponse])
          }
        } catch (openaiError) {
          console.error('OpenAI API error:', openaiError)
          // Fallback to local response
          const aiResponse: Message = {
            id: Date.now().toString(),
            content: getBudgetingResponse(content),
            role: 'assistant',
            timestamp: new Date()
          }
          
          setMessages(prev => [...prev, aiResponse])
        }
      }
    } catch (error) {
      console.error('Error sending message:', error)
      
      // Fallback to local response
      const aiResponse: Message = {
        id: Date.now().toString(),
        content: getBudgetingResponse(content),
        role: 'assistant',
        timestamp: new Date()
      }
      
      setMessages(prev => [...prev, aiResponse])
    } finally {
      setIsLoading(false)
    }
  }

  const clearMessages = () => {
    setMessages([])
  }

  return {
    messages,
    sendMessage,
    isLoading,
    clearMessages
  }
}
