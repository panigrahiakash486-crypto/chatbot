import Stripe from 'stripe'
import { DatabaseService } from './database'
import { logger } from '@/utils/logger'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16'
})

export class PaymentService {
  /**
   * Get or create Stripe customer for user
   */
  static async getOrCreateCustomer(userId: string, email: string): Promise<string> {
    try {
      // Check if user already has a Stripe customer ID
      const user = await DatabaseService.getUserById(userId)
      if (user?.stripe_customer_id) {
        return user.stripe_customer_id
      }

      // Create new Stripe customer
      const customer = await stripe.customers.create({
        email: email,
        metadata: {
          user_id: userId
        }
      })

      // Update user with Stripe customer ID
      await DatabaseService.updateUser(userId, {
        stripe_customer_id: customer.id
      })

      logger.info('Stripe customer created', { userId, customerId: customer.id })

      return customer.id
    } catch (error) {
      logger.error('Error creating Stripe customer:', error)
      throw error
    }
  }

  /**
   * Create subscription for user
   */
  static async createSubscription(
    customerId: string,
    priceId: string,
    userId: string
  ): Promise<Stripe.Subscription> {
    try {
      const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [{ price: priceId }],
        metadata: {
          user_id: userId
        }
      })

      logger.info('Subscription created', { userId, subscriptionId: subscription.id })

      return subscription
    } catch (error) {
      logger.error('Error creating subscription:', error)
      throw error
    }
  }

  /**
   * Update subscription
   */
  static async updateSubscription(
    subscriptionId: string,
    updates: Partial<Stripe.SubscriptionUpdateParams>
  ): Promise<Stripe.Subscription> {
    try {
      const subscription = await stripe.subscriptions.update(subscriptionId, updates)

      logger.info('Subscription updated', { subscriptionId, updates })

      return subscription
    } catch (error) {
      logger.error('Error updating subscription:', error)
      throw error
    }
  }

  /**
   * Cancel subscription
   */
  static async cancelSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    try {
      const subscription = await stripe.subscriptions.cancel(subscriptionId)

      logger.info('Subscription canceled', { subscriptionId })

      return subscription
    } catch (error) {
      logger.error('Error canceling subscription:', error)
      throw error
    }
  }

  /**
   * Get subscription details
   */
  static async getSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    try {
      const subscription = await stripe.subscriptions.retrieve(subscriptionId)
      return subscription
    } catch (error) {
      logger.error('Error retrieving subscription:', error)
      throw error
    }
  }

  /**
   * Get customer's subscriptions
   */
  static async getCustomerSubscriptions(customerId: string): Promise<Stripe.Subscription[]> {
    try {
      const subscriptions = await stripe.subscriptions.list({
        customer: customerId
      })

      return subscriptions.data
    } catch (error) {
      logger.error('Error retrieving customer subscriptions:', error)
      throw error
    }
  }

  /**
   * Create payment method
   */
  static async createPaymentMethod(
    customerId: string,
    paymentMethodId: string
  ): Promise<Stripe.PaymentMethod> {
    try {
      const paymentMethod = await stripe.paymentMethods.attach(paymentMethodId, {
        customer: customerId
      })

      logger.info('Payment method attached', { customerId, paymentMethodId })

      return paymentMethod
    } catch (error) {
      logger.error('Error attaching payment method:', error)
      throw error
    }
  }

  /**
   * Set default payment method
   */
  static async setDefaultPaymentMethod(
    customerId: string,
    paymentMethodId: string
  ): Promise<Stripe.Customer> {
    try {
      const customer = await stripe.customers.update(customerId, {
        invoice_settings: {
          default_payment_method: paymentMethodId
        }
      })

      logger.info('Default payment method set', { customerId, paymentMethodId })

      return customer
    } catch (error) {
      logger.error('Error setting default payment method:', error)
      throw error
    }
  }

  /**
   * Get payment methods for customer
   */
  static async getPaymentMethods(customerId: string): Promise<Stripe.PaymentMethod[]> {
    try {
      const paymentMethods = await stripe.paymentMethods.list({
        customer: customerId,
        type: 'card'
      })

      return paymentMethods.data
    } catch (error) {
      logger.error('Error retrieving payment methods:', error)
      throw error
    }
  }

  /**
   * Delete payment method
   */
  static async deletePaymentMethod(paymentMethodId: string): Promise<Stripe.PaymentMethod> {
    try {
      const paymentMethod = await stripe.paymentMethods.detach(paymentMethodId)

      logger.info('Payment method deleted', { paymentMethodId })

      return paymentMethod
    } catch (error) {
      logger.error('Error deleting payment method:', error)
      throw error
    }
  }

  /**
   * Create invoice
   */
  static async createInvoice(customerId: string, items: any[]): Promise<Stripe.Invoice> {
    try {
      const invoice = await stripe.invoices.create({
        customer: customerId,
        collection_method: 'charge_automatically'
      })

      // Add line items
      for (const item of items) {
        await stripe.invoiceItems.create({
          customer: customerId,
          invoice: invoice.id,
          amount: item.amount,
          currency: item.currency,
          description: item.description
        })
      }

      // Finalize and send invoice
      const finalizedInvoice = await stripe.invoices.finalizeInvoice(invoice.id)
      await stripe.invoices.sendInvoice(finalizedInvoice.id)

      logger.info('Invoice created and sent', { customerId, invoiceId: invoice.id })

      return finalizedInvoice
    } catch (error) {
      logger.error('Error creating invoice:', error)
      throw error
    }
  }

  /**
   * Get customer invoices
   */
  static async getCustomerInvoices(customerId: string, limit: number = 10): Promise<Stripe.Invoice[]> {
    try {
      const invoices = await stripe.invoices.list({
        customer: customerId,
        limit: limit
      })

      return invoices.data
    } catch (error) {
      logger.error('Error retrieving customer invoices:', error)
      throw error
    }
  }

  /**
   * Create refund
   */
  static async createRefund(
    paymentIntentId: string,
    amount?: number,
    reason?: string
  ): Promise<Stripe.Refund> {
    try {
      const refund = await stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount: amount,
        reason: reason as any
      })

      logger.info('Refund created', { paymentIntentId, refundId: refund.id })

      return refund
    } catch (error) {
      logger.error('Error creating refund:', error)
      throw error
    }
  }

  /**
   * Verify webhook signature
   */
  static verifyWebhookSignature(
    payload: string,
    signature: string,
    secret: string
  ): Stripe.Event {
    try {
      const event = stripe.webhooks.constructEvent(payload, signature, secret)
      return event
    } catch (error) {
      logger.error('Webhook signature verification failed:', error)
      throw error
    }
  }

  /**
   * Handle successful payment
   */
  static async handleSuccessfulPayment(paymentIntent: Stripe.PaymentIntent): Promise<void> {
    try {
      const userId = paymentIntent.metadata.user_id
      if (!userId) {
        logger.warn('Payment intent missing user_id metadata', { paymentIntentId: paymentIntent.id })
        return
      }

      // Update payment intent status in database
      await DatabaseService.updatePaymentIntentStatus(
        paymentIntent.id,
        'succeeded'
      )

      logger.info('Payment successful', { userId, paymentIntentId: paymentIntent.id })
    } catch (error) {
      logger.error('Error handling successful payment:', error)
      throw error
    }
  }

  /**
   * Handle failed payment
   */
  static async handleFailedPayment(paymentIntent: Stripe.PaymentIntent): Promise<void> {
    try {
      const userId = paymentIntent.metadata.user_id
      if (!userId) {
        logger.warn('Payment intent missing user_id metadata', { paymentIntentId: paymentIntent.id })
        return
      }

      // Update payment intent status in database
      await DatabaseService.updatePaymentIntentStatus(
        paymentIntent.id,
        'failed'
      )

      logger.info('Payment failed', { userId, paymentIntentId: paymentIntent.id })
    } catch (error) {
      logger.error('Error handling failed payment:', error)
      throw error
    }
  }
}



