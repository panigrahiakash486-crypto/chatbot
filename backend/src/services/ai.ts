import OpenAI from 'openai'
import { logger } from '@/utils/logger'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
})

export interface AIResponse {
  content: string
  tokens_used?: number
}

export class AIService {
  private static readonly SYSTEM_PROMPT = `You are BudgetBot, an expert AI budgeting and financial planning assistant. You help users with:

1. Budget Creation & Management
2. Savings Strategies & Emergency Funds
3. Debt Payoff Methods (Avalanche vs Snowball)
4. Investment Basics & Portfolio Advice
5. Expense Tracking & Optimization
6. Financial Planning & Goal Setting
7. Retirement Planning
8. Tax Optimization Strategies

Guidelines:
- Provide practical, actionable advice
- Use specific examples and calculations when helpful
- Break down complex topics into digestible steps
- Always prioritize building emergency funds first
- Emphasize the importance of starting early with investments
- Be encouraging but realistic about financial goals
- Use bullet points and formatting for clarity
- Keep responses comprehensive but not overwhelming
- Always end with a follow-up question to encourage engagement

Tone: Professional, encouraging, and educational. Be like a knowledgeable financial advisor who genuinely cares about helping people improve their financial health.`

  /**
   * Generate AI response for budgeting queries
   */
  static async generateBudgetingResponse(userMessage: string, userId: string): Promise<AIResponse> {
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: this.SYSTEM_PROMPT
          },
          {
            role: 'user',
            content: userMessage
          }
        ],
        max_tokens: 1000,
        temperature: 0.7,
        presence_penalty: 0.1,
        frequency_penalty: 0.1
      })

      const response = completion.choices[0]?.message?.content
      const tokensUsed = completion.usage?.total_tokens

      if (!response) {
        throw new Error('No response generated from AI')
      }

      logger.info('AI response generated', {
        userId,
        messageLength: userMessage.length,
        responseLength: response.length,
        tokensUsed
      })

      return {
        content: response,
        tokens_used: tokensUsed
      }
    } catch (error) {
      logger.error('AI service error:', error)
      
      // Fallback response if AI service fails
      return this.getFallbackResponse(userMessage)
    }
  }

  /**
   * Generate fallback response when AI service is unavailable
   */
  private static getFallbackResponse(userMessage: string): AIResponse {
    const message = userMessage.toLowerCase()
    
    // Budget creation
    if (message.includes('budget') && (message.includes('create') || message.includes('make'))) {
      return {
        content: `Creating a budget is the foundation of financial success! Here's a simple approach:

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

Would you like me to help you calculate specific percentages based on your income?`,
        tokens_used: 0
      }
    }

    // Savings strategies
    if (message.includes('save') && (message.includes('money') || message.includes('retirement'))) {
      return {
        content: `Great question! Here are proven savings strategies:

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

What specific savings goal are you working toward?`,
        tokens_used: 0
      }
    }

    // Debt management
    if (message.includes('debt') || message.includes('pay off')) {
      return {
        content: `Debt can feel overwhelming, but there are effective strategies to tackle it:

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

What type of debt are you dealing with? I can help you create a specific payoff plan.`,
        tokens_used: 0
      }
    }

    // Investment basics
    if (message.includes('invest') || message.includes('stock') || message.includes('portfolio')) {
      return {
        content: `Investing is key to building long-term wealth! Here's what you need to know:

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

Are you looking to start investing or optimize your current portfolio?`,
        tokens_used: 0
      }
    }

    // Default response
    return {
      content: `I'm here to help with all your budgeting and financial planning needs! 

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

I'm ready to provide personalized financial advice! 💰`,
      tokens_used: 0
    }
  }

  /**
   * Generate session title from first message
   */
  static generateSessionTitle(firstMessage: string): string {
    // Extract key words and create a title
    const words = firstMessage.split(' ').slice(0, 4)
    const title = words.join(' ')
    return title.length > 50 ? title.substring(0, 47) + '...' : title
  }

  /**
   * Analyze message sentiment and complexity
   */
  static analyzeMessage(message: string): {
    sentiment: 'positive' | 'neutral' | 'negative'
    complexity: 'simple' | 'moderate' | 'complex'
    topics: string[]
  } {
    const lowerMessage = message.toLowerCase()
    
    // Determine sentiment
    let sentiment: 'positive' | 'neutral' | 'negative' = 'neutral'
    if (lowerMessage.includes('help') || lowerMessage.includes('thanks') || lowerMessage.includes('great')) {
      sentiment = 'positive'
    } else if (lowerMessage.includes('problem') || lowerMessage.includes('struggle') || lowerMessage.includes('difficult')) {
      sentiment = 'negative'
    }

    // Determine complexity
    let complexity: 'simple' | 'moderate' | 'complex' = 'simple'
    if (lowerMessage.includes('portfolio') || lowerMessage.includes('investment') || lowerMessage.includes('tax')) {
      complexity = 'complex'
    } else if (lowerMessage.includes('budget') || lowerMessage.includes('debt') || lowerMessage.includes('save')) {
      complexity = 'moderate'
    }

    // Extract topics
    const topics: string[] = []
    if (lowerMessage.includes('budget')) topics.push('budgeting')
    if (lowerMessage.includes('debt')) topics.push('debt')
    if (lowerMessage.includes('save') || lowerMessage.includes('saving')) topics.push('savings')
    if (lowerMessage.includes('invest') || lowerMessage.includes('stock')) topics.push('investing')
    if (lowerMessage.includes('retirement')) topics.push('retirement')
    if (lowerMessage.includes('expense') || lowerMessage.includes('spending')) topics.push('expenses')

    return { sentiment, complexity, topics }
  }

  /**
   * Generate personalized advice based on user context
   */
  static async generatePersonalizedAdvice(
    userMessage: string,
    userContext: {
      subscription_plan: string
      previousMessages?: string[]
    }
  ): Promise<AIResponse> {
    const contextPrompt = `User Context:
- Subscription Plan: ${userContext.subscription_plan}
- Previous conversation topics: ${userContext.previousMessages?.join(', ') || 'None'}

Current message: ${userMessage}

Provide personalized advice considering their subscription level and previous conversations.`

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: this.SYSTEM_PROMPT + '\n\n' + contextPrompt
          },
          {
            role: 'user',
            content: userMessage
          }
        ],
        max_tokens: 1000,
        temperature: 0.7
      })

      const response = completion.choices[0]?.message?.content
      const tokensUsed = completion.usage?.total_tokens

      return {
        content: response || 'I apologize, but I encountered an issue generating a response. Please try again.',
        tokens_used: tokensUsed
      }
    } catch (error) {
      logger.error('Personalized advice error:', error)
      return this.getFallbackResponse(userMessage)
    }
  }
}



