import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { stripe } from '@/lib/stripe';
import type { Session } from 'next-auth';

/**
 * Create a Stripe Checkout Session for subscription
 */
export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions) as Session | null;
        if (!session?.user?.id) {
            return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
        }

        const { priceId, mode = 'subscription' } = await request.json();

        if (!priceId) {
            return NextResponse.json({ message: 'Price ID is required' }, { status: 400 });
        }

        // For demo purposes, if using the placeholder price ID, create a custom checkout
        if (priceId === 'price_premium_monthly') {
            const checkoutSession = await stripe.checkout.sessions.create({
                customer_email: session.user.email || undefined,
                line_items: [
                    {
                        price_data: {
                            currency: 'usd',
                            product_data: {
                                name: 'Premium Subscription',
                                description: 'Access to premium prompts and features',
                            },
                            unit_amount: 1400, // $14.00 in cents
                            recurring: {
                                interval: 'month',
                            },
                        },
                        quantity: 1,
                    },
                ],
                mode: 'subscription',
                success_url: `${process.env.NEXTAUTH_URL}/subscription?success=true&session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: `${process.env.NEXTAUTH_URL}/subscription?canceled=true`,
                metadata: {
                    userId: session.user.id,
                },
                subscription_data: {
                    metadata: {
                        userId: session.user.id,
                    },
                },
            });

            return NextResponse.json({
                sessionId: checkoutSession.id,
                url: checkoutSession.url
            });
        }

        // Create Stripe checkout session with existing price ID
        const checkoutSession = await stripe.checkout.sessions.create({
            customer_email: session.user.email || undefined,
            line_items: [
                {
                    price: priceId,
                    quantity: 1,
                },
            ],
            mode: mode as 'subscription' | 'payment',
            success_url: `${process.env.NEXTAUTH_URL}/subscription?success=true&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.NEXTAUTH_URL}/subscription?canceled=true`,
            metadata: {
                userId: session.user.id,
            },
            // For subscription mode
            ...(mode === 'subscription' && {
                subscription_data: {
                    metadata: {
                        userId: session.user.id,
                    },
                },
            }),
            // For payment mode (one-time purchases)
            ...(mode === 'payment' && {
                payment_intent_data: {
                    metadata: {
                        userId: session.user.id,
                    },
                },
            }),
        });

        return NextResponse.json({
            sessionId: checkoutSession.id,
            url: checkoutSession.url
        });

    } catch (error) {
        console.error('Stripe checkout error:', error);

        // Handle specific Stripe errors
        if (error instanceof Error) {
            if (error.message.includes('No such price')) {
                return NextResponse.json(
                    { message: 'Invalid price configuration. Please contact support.' },
                    { status: 400 }
                );
            }
            if (error.message.includes('API key')) {
                return NextResponse.json(
                    { message: 'Payment system configuration error. Please contact support.' },
                    { status: 500 }
                );
            }
        }

        return NextResponse.json(
            { message: 'Failed to create checkout session. Please try again.' },
            { status: 500 }
        );
    }
}
