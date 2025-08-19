import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { headers } from 'next/headers';
import connectToMongoDB from '@/lib/mongodb';
import User from '@/models/User';
import Purchase from '@/models/Purchase';

/**
 * Stripe webhook handler for processing subscription events
 */
export async function POST(request: NextRequest) {
    const body = await request.text();
    const signature = (await headers()).get('stripe-signature');

    if (!signature) {
        return NextResponse.json({ message: 'No signature found' }, { status: 400 });
    }

    if (!process.env.STRIPE_WEBHOOK_SECRET) {
        return NextResponse.json({ message: 'Webhook secret not configured' }, { status: 500 });
    }

    let event;

    try {
        event = stripe.webhooks.constructEvent(
            body,
            signature,
            process.env.STRIPE_WEBHOOK_SECRET
        );
    } catch (error) {
        console.error('Webhook signature verification failed:', error);
        return NextResponse.json({ message: 'Invalid signature' }, { status: 400 });
    }

    try {
        await connectToMongoDB();

        switch (event.type) {
            case 'checkout.session.completed': {
                const session = event.data.object;
                const userId = session.metadata?.userId;
                const promptId = session.metadata?.promptId;

                if (userId && session.mode === 'subscription') {
                    // Update user to premium status
                    await User.findByIdAndUpdate(userId, {
                        isPremium: true,
                        stripeCustomerId: session.customer,
                        stripeSubscriptionId: session.subscription,
                    });
                    console.log(`User ${userId} upgraded to premium`);
                } else if (userId && promptId && session.mode === 'payment') {
                    const purchaseType = session.metadata?.purchaseType;

                    if (purchaseType === 'single-version') {
                        // Handle single version purchase
                        const versionType = session.metadata?.versionType;

                        // Create purchase record
                        await Purchase.create({
                            user: userId,
                            prompt: promptId,
                            promptVersions: [versionType],
                            totalAmount: session.amount_total ? session.amount_total / 100 : 0,
                            status: 'completed',
                            stripePaymentIntentId: session.payment_intent
                        });

                        console.log(`User ${userId} purchased ${versionType} version of prompt ${promptId}`);
                    } else if (purchaseType === 'bundle') {
                        // Handle bundle purchase
                        const versionTypes = JSON.parse(session.metadata?.versionTypes || '[]');

                        // Create purchase record
                        await Purchase.create({
                            user: userId,
                            prompt: promptId,
                            promptVersions: versionTypes,
                            totalAmount: session.amount_total ? session.amount_total / 100 : 0,
                            status: 'completed',
                            stripePaymentIntentId: session.payment_intent
                        });

                        console.log(`User ${userId} purchased bundle (${versionTypes.join(', ')}) of prompt ${promptId}`);
                    } else {
                        // Legacy prompt purchase handling
                        await User.findByIdAndUpdate(userId, {
                            $addToSet: { purchases: promptId }
                        });
                        console.log(`User ${userId} purchased prompt ${promptId}`);
                    }
                }
                break;
            }

            case 'customer.subscription.updated': {
                const subscription = event.data.object;
                const customerId = subscription.customer;

                // Find user by Stripe customer ID
                const user = await User.findOne({ stripeCustomerId: customerId });
                if (user) {
                    const isActive = subscription.status === 'active';
                    await User.findByIdAndUpdate(user._id, {
                        isPremium: isActive,
                        stripeSubscriptionStatus: subscription.status,
                    });
                    console.log(`User ${user._id} subscription status: ${subscription.status}`);
                }
                break;
            }

            case 'customer.subscription.deleted': {
                const subscription = event.data.object;
                const customerId = subscription.customer;

                // Find user by Stripe customer ID and downgrade
                const user = await User.findOne({ stripeCustomerId: customerId });
                if (user) {
                    await User.findByIdAndUpdate(user._id, {
                        isPremium: false,
                        stripeSubscriptionStatus: 'canceled',
                    });
                    console.log(`User ${user._id} subscription canceled`);
                }
                break;
            }

            case 'invoice.payment_succeeded': {
                const invoice = event.data.object;
                const customerId = invoice.customer;

                // Update user payment status
                const user = await User.findOne({ stripeCustomerId: customerId });
                if (user) {
                    await User.findByIdAndUpdate(user._id, {
                        lastPaymentDate: new Date(),
                        stripeSubscriptionStatus: 'active',
                    });
                    console.log(`Payment succeeded for user ${user._id}`);
                }
                break;
            }

            case 'invoice.payment_failed': {
                const invoice = event.data.object;
                const customerId = invoice.customer;

                // Handle failed payment
                const user = await User.findOne({ stripeCustomerId: customerId });
                if (user) {
                    await User.findByIdAndUpdate(user._id, {
                        stripeSubscriptionStatus: 'past_due',
                    });
                    console.log(`Payment failed for user ${user._id}`);
                }
                break;
            }

            default:
                console.log(`Unhandled event type: ${event.type}`);
        }

        return NextResponse.json({ received: true });

    } catch (error) {
        console.error('Webhook processing error:', error);
        return NextResponse.json(
            { message: 'Webhook processing failed' },
            { status: 500 }
        );
    }
}
