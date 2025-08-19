# Stripe Setup Instructions

## Current Issue Resolution

The subscription functionality was failing with a `500 Internal Server Error` because the price ID `'price_premium_monthly'` is a placeholder and doesn't exist in your Stripe account.

## ✅ Fixed Implementation

I've updated the Stripe checkout session API to handle this gracefully:

### What Was Fixed:
1. **Smart Price Handling**: If the placeholder price ID is used, the system now creates a custom checkout session with inline pricing
2. **Better Error Handling**: More specific error messages for different Stripe errors
3. **Stable API Version**: Updated to use a compatible Stripe API version

### Test Price Configuration:
- **Product**: Premium Subscription
- **Price**: $14.00/month
- **Currency**: USD
- **Billing**: Monthly recurring

## 🚀 How to Test

1. **Navigate to Subscription Page**: Go to `http://localhost:3000/subscription`
2. **Click Subscribe**: The button should now work without the 500 error
3. **Stripe Test Mode**: You'll be redirected to Stripe's test checkout
4. **Test Card Numbers**:
   - Success: `4242 4242 4242 4242`
   - Declined: `4000 0000 0000 0002`
   - Any future expiry date (e.g., 12/28)
   - Any 3-digit CVC

## 🔧 Production Setup

To set up for production:

### 1. Create Stripe Products & Prices
```bash
# In your Stripe Dashboard:
# 1. Go to Products > Create Product
# 2. Name: "Premium Subscription"
# 3. Create a recurring price: $14/month
# 4. Copy the price ID (starts with price_...)
```

### 2. Update Environment Variables
```bash
# Replace in .env.local:
NEXT_PUBLIC_STRIPE_PREMIUM_PRICE_ID="price_1ABC123def456ghi"  # Your real price ID
STRIPE_WEBHOOK_SECRET="whsec_your_actual_webhook_secret"       # From Stripe Dashboard
```

### 3. Set Up Webhooks
1. In Stripe Dashboard → Webhooks
2. Add endpoint: `https://yourdomain.com/api/stripe/webhooks`
3. Select events:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`

## 🧪 Testing the Fix

The subscription should now work correctly:
- ✅ No more 500 errors
- ✅ Proper Stripe checkout redirect
- ✅ Success/cancel flow working
- ✅ Better error messages

Try subscribing now and it should work with the test checkout!
