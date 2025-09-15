import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Check, Star } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { apiClient } from '../lib/supabase'

interface SubscriptionPlansProps {
  onBackToChat: () => void
}

export function SubscriptionPlans({ onBackToChat }: SubscriptionPlansProps) {
  const [plans, setPlans] = useState<any[]>([])
  const [, setLoading] = useState(true)
  const { profile } = useAuth()

  useEffect(() => {
    loadPlans()
  }, [])

  const loadPlans = async () => {
    try {
      const response = await apiClient.getPlans()
      if (response.success && response.data) {
        setPlans(response.data.plans)
      }
    } catch (error) {
      console.error('Error loading plans:', error)
      // Fallback to default plans
      setPlans([
        {
          id: 'free',
          name: 'Free',
          price: 0,
          currency: 'usd',
          interval: 'month',
          features: [
            '5 chat sessions per month',
            'Basic budgeting advice',
            'Expense tracking tips',
            'Community support'
          ],
          limitations: [
            'Limited AI responses',
            'No chat history',
            'Basic features only'
          ],
          popular: false,
          icon: '🆓'
        },
        {
          id: 'pro',
          name: 'Pro',
          price: 999,
          currency: 'usd',
          interval: 'month',
          features: [
            'Unlimited chat sessions',
            'Advanced AI budgeting assistant',
            'Chat history & session management',
            'Custom budget templates',
            'Priority support',
            'Export conversations'
          ],
          limitations: [],
          popular: true,
          icon: '⭐'
        },
        {
          id: 'premium',
          name: 'Premium',
          price: 1999,
          currency: 'usd',
          interval: 'month',
          features: [
            'Everything in Pro',
            'Investment advice & portfolio analysis',
            'Tax optimization strategies',
            'Retirement planning tools',
            'Financial goal tracking',
            'Advanced analytics & reports',
            '1-on-1 financial consultation',
            'API access for integrations'
          ],
          limitations: [],
          popular: false,
          icon: '👑'
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleUpgrade = async (planId: string) => {
    if (!profile) return
    
    try {
      // Create checkout session
      const response = await apiClient.createCheckout(
        planId,
        `${window.location.origin}/success`,
        `${window.location.origin}/cancel`
      )
      
      if (response.success && response.data) {
        // Redirect to Stripe checkout
        window.location.href = response.data.checkout_url
      }
    } catch (error) {
      console.error('Error creating checkout:', error)
      alert('Failed to create checkout session. Please try again.')
    }
  }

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
            <h1 className="text-xl font-semibold">Subscription Plans</h1>
            <p className="text-sm text-muted-foreground">
              Choose the plan that fits your budgeting needs
            </p>
          </div>
        </div>
      </motion.div>

      {/* Plans Grid */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-center mb-8"
          >
            <h2 className="text-3xl font-bold mb-4 gradient-text">
              Choose Your Plan
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Unlock advanced features and unlimited access to your AI budgeting assistant. 
              All plans include our core budgeting tools with different levels of AI assistance.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {plans.map((plan, index) => (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
                className={`plan-card ${plan.popular ? 'featured' : ''} relative`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <div className="bg-gradient-to-r from-primary to-secondary text-white px-4 py-1 rounded-full text-sm font-medium flex items-center space-x-1">
                      <Star className="w-4 h-4" />
                      <span>Most Popular</span>
                    </div>
                  </div>
                )}

                <div className="text-center mb-6">
                  <div className="text-4xl mb-2">{plan.icon}</div>
                  <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                  <div className="mb-2">
                    <span className="text-4xl font-bold">
                      {plan.price === 0 ? 'Free' : `$${(plan.price / 100).toFixed(2)}`}
                    </span>
                    <span className="text-muted-foreground">
                      {plan.price === 0 ? '' : `/${plan.interval}`}
                    </span>
                  </div>
                  <p className="text-muted-foreground">{plan.description}</p>
                </div>

                <div className="space-y-4 mb-6">
                  <div>
                    <h4 className="font-semibold mb-2 text-green-400">✓ Features</h4>
                    <ul className="space-y-2">
                      {plan.features.map((feature: string, idx: number) => (
                        <li key={idx} className="flex items-start space-x-2 text-sm">
                          <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {plan.limitations.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-2 text-red-400">⚠ Limitations</h4>
                      <ul className="space-y-2">
                        {plan.limitations.map((limitation: string, idx: number) => (
                          <li key={idx} className="flex items-start space-x-2 text-sm text-red-400">
                            <span className="w-4 h-4 mt-0.5 flex-shrink-0">⚠</span>
                            <span>{limitation}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleUpgrade(plan.id)}
                  disabled={profile?.subscription_plan === plan.id}
                  className={`w-full py-3 px-4 rounded-xl font-medium transition-all duration-300 ${
                    profile?.subscription_plan === plan.id
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30 cursor-not-allowed'
                      : plan.popular
                      ? 'btn-primary'
                      : 'btn-secondary'
                  }`}
                >
                  {profile?.subscription_plan === plan.id ? (
                    'Current Plan'
                  ) : plan.id === 'free' ? (
                    'Downgrade'
                  ) : (
                    `Upgrade to ${plan.name}`
                  )}
                </motion.button>
              </motion.div>
            ))}
          </div>

          {/* FAQ Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-12"
          >
            <h3 className="text-2xl font-bold text-center mb-8">Frequently Asked Questions</h3>
            <div className="grid md:grid-cols-2 gap-6">
              {[
                {
                  q: "Can I change my plan anytime?",
                  a: "Yes! You can upgrade or downgrade your plan at any time. Changes take effect immediately."
                },
                {
                  q: "What happens to my chat history?",
                  a: "Your chat history is preserved when you upgrade. Free users have limited history access."
                },
                {
                  q: "Is there a free trial?",
                  a: "Yes! All new users start with the Free plan. You can upgrade anytime to unlock more features."
                },
                {
                  q: "Do you offer refunds?",
                  a: "We offer a 30-day money-back guarantee for all paid plans. Contact support for assistance."
                }
              ].map((faq, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 + index * 0.1 }}
                  className="card"
                >
                  <h4 className="font-semibold mb-2">{faq.q}</h4>
                  <p className="text-muted-foreground text-sm">{faq.a}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
