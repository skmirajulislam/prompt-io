import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { stripe } from '@/lib/stripe';
import connectToMongoDB from '@/lib/mongodb';
import Prompt from '@/models/Prompt';
import type { Session } from 'next-auth';

/**
 * Create a Stripe Checkout Session for individual prompt purchase
 */
export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions) as Session | null;
        if (!session?.user?.id) {
            return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
        }

        const { promptId } = await request.json();

        if (!promptId) {
            return NextResponse.json({ message: 'Prompt ID is required' }, { status: 400 });
        }

        // Get prompt details
        await connectToMongoDB();
        const prompt = await Prompt.findById(promptId).lean() as any;

        if (!prompt) {
            return NextResponse.json({ message: 'Prompt not found' }, { status: 404 });
        }

        if (!prompt.price || prompt.price === 0) {
            return NextResponse.json({ message: 'This prompt is free' }, { status: 400 });
        }

        // Create checkout session for one-time payment
        const checkoutSession = await stripe.checkout.sessions.create({
            customer_email: session.user.email || undefined,
            line_items: [
                {
                    price_data: {
                        currency: 'usd',
                        product_data: {
                            name: `Prompt: ${prompt.title}`,
                            description: prompt.description,
                        },
                        unit_amount: Math.round(prompt.price * 100), // Convert to cents
                    },
                    quantity: 1,
                },
            ],
            mode: 'payment', // One-time payment
            success_url: `${process.env.NEXTAUTH_URL}/prompts/${promptId}?purchase=success&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.NEXTAUTH_URL}/prompts/${promptId}?purchase=canceled`,
            metadata: {
                userId: session.user.id,
                promptId: promptId,
                type: 'prompt_purchase'
            },
        });

        return NextResponse.json({ url: checkoutSession.url });
    } catch (error) {
        console.error('Error creating checkout session:', error);
        return NextResponse.json(
            { message: 'Failed to create checkout session' },
            { status: 500 }
        );
    }
}
