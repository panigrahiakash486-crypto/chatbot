import { Router, Request, Response } from 'express'
import { PaymentService } from '@/services/payment'
import { DatabaseService } from '@/services/database'
import { asyncHandler } from '@/middleware/errorHandler'
import { logger } from '@/utils/logger'

const router = Router()

/**
 * @route   POST /api/webhooks/stripe
 * @desc    Handle Stripe webhooks
 * @access  Public (but verified with signature)
 */
router.post('/stripe', asyncHandler(async (req: Request, res: Response) => {
  const signature = req.headers['stripe-signature'] as string
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

  if (!signature) {
    logger.warn('Stripe webhook missing signature')
    return res.status(400).send('Missing signature')
  }

  try {
    // Verify webhook signature
    const event = PaymentService.verifyWebhookSignature(
      JSON.stringify(req.body),
      signature,
      webhookSecret
    )

    logger.info('Stripe webhook received', { type: event.type, id: event.id })

    // Handle different event types
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutSessionCompleted(event.data.object as any)
        break

      case 'customer.subscription.created':
        await handleSubscriptionCreated(event.data.object as any)
        break

      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object as any)
        break

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object as any)
        break

      case 'invoice.payment_succeeded':
        await handleInvoicePaymentSucceeded(event.data.object as any)
        break

      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event.data.object as any)
        break

      case 'payment_intent.succeeded':
        await PaymentService.handleSuccessfulPayment(event.data.object as any)
        break

      case 'payment_intent.payment_failed':
        await PaymentService.handleFailedPayment(event.data.object as any)
        break

      default:
        logger.info('Unhandled webhook event type', { type: event.type })
    }

    res.json({ received: true })
  } catch (error) {
    logger.error('Stripe webhook error:', error)
    res.status(400).send('Webhook error')
  }
}))

/**
 * Handle checkout session completed
 */
async function handleCheckoutSessionCompleted(session: any): Promise<void> {
  try {
    const userId = session.metadata.user_id
    const planId = session.metadata.plan_id

    if (!userId || !planId) {
      logger.warn('Checkout session missing metadata', { sessionId: session.id })
      return
    }

    // Get subscription details
    const subscription = await PaymentService.getSubscription(session.subscription)

    // Update user subscription
    await DatabaseService.updateUserSubscription(userId, {
      subscription_plan: getPlanFromPriceId(subscription.items.data[0].price.id),
      subscription_status: 'active',
      subscription_end_date: new Date(subscription.current_period_end * 1000)
    })

    logger.info('Checkout session completed', { userId, planId, subscriptionId: subscription.id })
  } catch (error) {
    logger.error('Error handling checkout session completed:', error)
  }
}

/**
 * Handle subscription created
 */
async function handleSubscriptionCreated(subscription: any): Promise<void> {
  try {
    const userId = subscription.metadata.user_id

    if (!userId) {
      logger.warn('Subscription missing user_id metadata', { subscriptionId: subscription.id })
      return
    }

    // Update user subscription
    await DatabaseService.updateUserSubscription(userId, {
      subscription_plan: getPlanFromPriceId(subscription.items.data[0].price.id),
      subscription_status: 'active',
      subscription_end_date: new Date(subscription.current_period_end * 1000)
    })

    logger.info('Subscription created', { userId, subscriptionId: subscription.id })
  } catch (error) {
    logger.error('Error handling subscription created:', error)
  }
}

/**
 * Handle subscription updated
 */
async function handleSubscriptionUpdated(subscription: any): Promise<void> {
  try {
    const userId = subscription.metadata.user_id

    if (!userId) {
      logger.warn('Subscription missing user_id metadata', { subscriptionId: subscription.id })
      return
    }

    // Determine subscription status
    let status: 'active' | 'canceled' | 'past_due' | 'unpaid' = 'active'
    if (subscription.status === 'canceled') {
      status = 'canceled'
    } else if (subscription.status === 'past_due') {
      status = 'past_due'
    } else if (subscription.status === 'unpaid') {
      status = 'unpaid'
    }

    // Update user subscription
    await DatabaseService.updateUserSubscription(userId, {
      subscription_status: status,
      subscription_end_date: subscription.cancel_at_period_end 
        ? new Date(subscription.current_period_end * 1000)
        : null
    })

    logger.info('Subscription updated', { userId, subscriptionId: subscription.id, status })
  } catch (error) {
    logger.error('Error handling subscription updated:', error)
  }
}

/**
 * Handle subscription deleted
 */
async function handleSubscriptionDeleted(subscription: any): Promise<void> {
  try {
    const userId = subscription.metadata.user_id

    if (!userId) {
      logger.warn('Subscription missing user_id metadata', { subscriptionId: subscription.id })
      return
    }

    // Downgrade user to free plan
    await DatabaseService.updateUserSubscription(userId, {
      subscription_plan: 'free',
      subscription_status: 'canceled',
      subscription_end_date: new Date()
    })

    logger.info('Subscription deleted', { userId, subscriptionId: subscription.id })
  } catch (error) {
    logger.error('Error handling subscription deleted:', error)
  }
}

/**
 * Handle invoice payment succeeded
 */
async function handleInvoicePaymentSucceeded(invoice: any): Promise<void> {
  try {
    const customerId = invoice.customer
    const user = await DatabaseService.getUserByStripeCustomerId(customerId)

    if (!user) {
      logger.warn('Invoice payment succeeded for unknown customer', { customerId })
      return
    }

    // Update subscription status to active
    await DatabaseService.updateUserSubscription(user.id, {
      subscription_status: 'active'
    })

    logger.info('Invoice payment succeeded', { userId: user.id, invoiceId: invoice.id })
  } catch (error) {
    logger.error('Error handling invoice payment succeeded:', error)
  }
}

/**
 * Handle invoice payment failed
 */
async function handleInvoicePaymentFailed(invoice: any): Promise<void> {
  try {
    const customerId = invoice.customer
    const user = await DatabaseService.getUserByStripeCustomerId(customerId)

    if (!user) {
      logger.warn('Invoice payment failed for unknown customer', { customerId })
      return
    }

    // Update subscription status to past_due
    await DatabaseService.updateUserSubscription(user.id, {
      subscription_status: 'past_due'
    })

    logger.info('Invoice payment failed', { userId: user.id, invoiceId: invoice.id })
  } catch (error) {
    logger.error('Error handling invoice payment failed:', error)
  }
}

/**
 * Get plan name from Stripe price ID
 */
function getPlanFromPriceId(priceId: string): 'free' | 'pro' | 'premium' {
  // This would typically be stored in the database
  // For now, we'll use a simple mapping
  const priceMapping: { [key: string]: 'free' | 'pro' | 'premium' } = {
    'price_pro_monthly': 'pro',
    'price_premium_monthly': 'premium',
    'price_pro_yearly': 'pro',
    'price_premium_yearly': 'premium'
  }

  return priceMapping[priceId] || 'free'
}

export default router



