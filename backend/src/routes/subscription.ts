import { Router, Request, Response } from 'express'
import { body, validationResult } from 'express-validator'
import Stripe from 'stripe'
import { ResponseUtils } from '@/utils'
import { DatabaseService } from '@/services/database'
import { PaymentService } from '@/services/payment'
import { asyncHandler, ValidationError, NotFoundError, ConflictError } from '@/middleware/errorHandler'
import { authenticateToken } from '@/middleware/auth'
import { logger } from '@/utils/logger'

const router = Router()

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16'
})

/**
 * @route   GET /api/subscription/plans
 * @desc    Get available subscription plans
 * @access  Public
 */
router.get('/plans', asyncHandler(async (req: Request, res: Response) => {
  try {
    const plans = await DatabaseService.getSubscriptionPlans()

    res.json(
      ResponseUtils.createResponse(true, {
        plans: plans.map(plan => ({
          id: plan.id,
          name: plan.name,
          price: plan.price,
          currency: plan.currency,
          interval: plan.interval,
          features: plan.features,
          limits: plan.limits,
          stripe_price_id: plan.stripe_price_id
        }))
      }, 'Subscription plans retrieved successfully')
    )
  } catch (error) {
    logger.error('Get plans error:', error)
    throw error
  }
}))

/**
 * @route   GET /api/subscription/current
 * @desc    Get user's current subscription
 * @access  Private
 */
router.get('/current', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.user_id

  try {
    const user = await DatabaseService.getUserById(userId)
    if (!user) {
      throw new NotFoundError('User not found')
    }

    const limits = await DatabaseService.checkSubscriptionLimits(userId)
    const usageStats = await DatabaseService.getUsageStats(userId)

    res.json(
      ResponseUtils.createResponse(true, {
        subscription: {
          plan: user.subscription_plan,
          status: user.subscription_status,
          end_date: user.subscription_end_date,
          customer_id: user.stripe_customer_id
        },
        limits: {
          sessions_limit: limits.sessions_limit,
          sessions_used: limits.sessions_used,
          plan_name: limits.plan_name
        },
        usage: usageStats || {
          sessions_used: 0,
          messages_sent: 0,
          tokens_consumed: 0
        }
      }, 'Current subscription retrieved successfully')
    )
  } catch (error) {
    logger.error('Get current subscription error:', error)
    throw error
  }
}))

/**
 * @route   POST /api/subscription/create-checkout
 * @desc    Create Stripe checkout session for subscription
 * @access  Private
 */
router.post('/create-checkout', authenticateToken, [
  body('plan_id')
    .notEmpty()
    .withMessage('Plan ID is required'),
  body('success_url')
    .isURL()
    .withMessage('Valid success URL is required'),
  body('cancel_url')
    .isURL()
    .withMessage('Valid cancel URL is required')
], asyncHandler(async (req: Request, res: Response) => {
  // Check validation errors
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json(
      ResponseUtils.createErrorResponse('Validation failed', 400, errors.array())
    )
  }

  const { plan_id, success_url, cancel_url } = req.body
  const userId = req.user!.user_id

  try {
    // Get plan details
    const plans = await DatabaseService.getSubscriptionPlans()
    const plan = plans.find(p => p.id === plan_id)
    
    if (!plan) {
      throw new NotFoundError('Subscription plan not found')
    }

    // Get or create Stripe customer
    let customerId = await PaymentService.getOrCreateCustomer(userId, req.user!.email)

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price: plan.stripe_price_id || 'price_default',
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: success_url,
      cancel_url: cancel_url,
      metadata: {
        user_id: userId,
        plan_id: plan_id
      },
      subscription_data: {
        metadata: {
          user_id: userId,
          plan_id: plan_id
        }
      }
    })

    logger.info('Checkout session created', { userId, planId: plan_id, sessionId: session.id })

    res.json(
      ResponseUtils.createResponse(true, {
        checkout_url: session.url,
        session_id: session.id
      }, 'Checkout session created successfully')
    )
  } catch (error) {
    logger.error('Create checkout error:', error)
    throw error
  }
}))

/**
 * @route   POST /api/subscription/create-payment-intent
 * @desc    Create payment intent for one-time payments
 * @access  Private
 */
router.post('/create-payment-intent', authenticateToken, [
  body('amount')
    .isInt({ min: 50 })
    .withMessage('Amount must be at least 50 cents'),
  body('currency')
    .optional()
    .isIn(['usd', 'eur', 'gbp'])
    .withMessage('Currency must be usd, eur, or gbp')
], asyncHandler(async (req: Request, res: Response) => {
  // Check validation errors
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json(
      ResponseUtils.createErrorResponse('Validation failed', 400, errors.array())
    )
  }

  const { amount, currency = 'usd' } = req.body
  const userId = req.user!.user_id

  try {
    // Get or create Stripe customer
    const customerId = await PaymentService.getOrCreateCustomer(userId, req.user!.email)

    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount,
      currency: currency,
      customer: customerId,
      metadata: {
        user_id: userId
      }
    })

    // Store payment intent in database
    await DatabaseService.createPaymentIntent({
      user_id: userId,
      amount: amount,
      currency: currency,
      stripe_payment_intent_id: paymentIntent.id,
      status: 'pending'
    })

    logger.info('Payment intent created', { userId, amount, currency, paymentIntentId: paymentIntent.id })

    res.json(
      ResponseUtils.createResponse(true, {
        client_secret: paymentIntent.client_secret,
        payment_intent_id: paymentIntent.id
      }, 'Payment intent created successfully')
    )
  } catch (error) {
    logger.error('Create payment intent error:', error)
    throw error
  }
}))

/**
 * @route   POST /api/subscription/cancel
 * @desc    Cancel user's subscription
 * @access  Private
 */
router.post('/cancel', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.user_id

  try {
    const user = await DatabaseService.getUserById(userId)
    if (!user || !user.stripe_customer_id) {
      throw new NotFoundError('No active subscription found')
    }

    // Get customer's subscriptions from Stripe
    const subscriptions = await stripe.subscriptions.list({
      customer: user.stripe_customer_id,
      status: 'active'
    })

    if (subscriptions.data.length === 0) {
      throw new NotFoundError('No active subscription found')
    }

    // Cancel the subscription
    const subscription = await stripe.subscriptions.update(subscriptions.data[0].id, {
      cancel_at_period_end: true
    })

    // Update user subscription status
    await DatabaseService.updateUserSubscription(userId, {
      subscription_status: 'canceled',
      subscription_end_date: new Date(subscription.current_period_end * 1000)
    })

    logger.info('Subscription canceled', { userId, subscriptionId: subscription.id })

    res.json(
      ResponseUtils.createResponse(true, {
        subscription_id: subscription.id,
        cancel_at: subscription.cancel_at,
        current_period_end: subscription.current_period_end
      }, 'Subscription canceled successfully')
    )
  } catch (error) {
    logger.error('Cancel subscription error:', error)
    throw error
  }
}))

/**
 * @route   POST /api/subscription/reactivate
 * @desc    Reactivate canceled subscription
 * @access  Private
 */
router.post('/reactivate', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.user_id

  try {
    const user = await DatabaseService.getUserById(userId)
    if (!user || !user.stripe_customer_id) {
      throw new NotFoundError('No subscription found')
    }

    // Get customer's subscriptions from Stripe
    const subscriptions = await stripe.subscriptions.list({
      customer: user.stripe_customer_id,
      status: 'active'
    })

    if (subscriptions.data.length === 0) {
      throw new NotFoundError('No active subscription found')
    }

    // Reactivate the subscription
    const subscription = await stripe.subscriptions.update(subscriptions.data[0].id, {
      cancel_at_period_end: false
    })

    // Update user subscription status
    await DatabaseService.updateUserSubscription(userId, {
      subscription_status: 'active',
      subscription_end_date: null
    })

    logger.info('Subscription reactivated', { userId, subscriptionId: subscription.id })

    res.json(
      ResponseUtils.createResponse(true, {
        subscription_id: subscription.id,
        status: subscription.status
      }, 'Subscription reactivated successfully')
    )
  } catch (error) {
    logger.error('Reactivate subscription error:', error)
    throw error
  }
}))

/**
 * @route   GET /api/subscription/invoices
 * @desc    Get user's payment history
 * @access  Private
 */
router.get('/invoices', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.user_id
  const limit = parseInt(req.query.limit as string) || 10

  try {
    const user = await DatabaseService.getUserById(userId)
    if (!user || !user.stripe_customer_id) {
      return res.json(
        ResponseUtils.createResponse(true, { invoices: [] }, 'No invoices found')
      )
    }

    // Get invoices from Stripe
    const invoices = await stripe.invoices.list({
      customer: user.stripe_customer_id,
      limit: limit
    })

    const formattedInvoices = invoices.data.map(invoice => ({
      id: invoice.id,
      amount_paid: invoice.amount_paid,
      currency: invoice.currency,
      status: invoice.status,
      created: invoice.created,
      period_start: invoice.period_start,
      period_end: invoice.period_end,
      invoice_pdf: invoice.invoice_pdf,
      hosted_invoice_url: invoice.hosted_invoice_url
    }))

    res.json(
      ResponseUtils.createResponse(true, {
        invoices: formattedInvoices,
        has_more: invoices.has_more
      }, 'Invoices retrieved successfully')
    )
  } catch (error) {
    logger.error('Get invoices error:', error)
    throw error
  }
}))

/**
 * @route   GET /api/subscription/usage
 * @desc    Get detailed usage statistics
 * @access  Private
 */
router.get('/usage', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.user_id
  const months = parseInt(req.query.months as string) || 6

  try {
    const currentMonth = new Date().toISOString().slice(0, 7)
    const usageData = []

    // Get usage for the last N months
    for (let i = 0; i < months; i++) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      const month = date.toISOString().slice(0, 7)
      
      const usage = await DatabaseService.getUsageStats(userId, month)
      usageData.push({
        month,
        sessions_used: usage?.sessions_used || 0,
        messages_sent: usage?.messages_sent || 0,
        tokens_consumed: usage?.tokens_consumed || 0
      })
    }

    res.json(
      ResponseUtils.createResponse(true, {
        usage: usageData.reverse(), // Show oldest to newest
        current_month: currentMonth
      }, 'Usage statistics retrieved successfully')
    )
  } catch (error) {
    logger.error('Get usage error:', error)
    throw error
  }
}))

export default router



