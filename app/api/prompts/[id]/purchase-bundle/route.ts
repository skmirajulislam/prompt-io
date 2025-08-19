import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/mongodb';
import Prompt from '@/models/Prompt';
import Purchase from '@/models/Purchase';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2025-07-30.basil',
});

/**
 * POST /api/prompts/[id]/purchase-bundle
 * Create a Stripe checkout session for purchasing multiple prompt versions
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);

    if (!session) {
        return NextResponse.json({ message: 'Authentication required' }, { status: 401 });
    }

    try {
        await connectToDatabase();
        const { id: promptId } = await params;
        const { versionTypes, totalPrice } = await request.json();

        // Validate input
        if (!Array.isArray(versionTypes) || !versionTypes.length) {
            return NextResponse.json({ message: 'Version types are required' }, { status: 400 });
        }

        if (typeof totalPrice !== 'number' || totalPrice <= 0) {
            return NextResponse.json({ message: 'Valid total price is required' }, { status: 400 });
        }

        // Fetch the prompt
        const prompt = await Prompt.findById(promptId);
        if (!prompt) {
            return NextResponse.json({ message: 'Prompt not found' }, { status: 404 });
        }

        // Check if user already purchased any of these versions
        const existingPurchase = await Purchase.findOne({
            user: (session as { user?: { id: string } }).user?.id,
            prompt: promptId,
            status: 'completed'
        });

        if (existingPurchase) {
            const alreadyOwned = versionTypes.filter(type =>
                (existingPurchase as { promptVersions?: string[] }).promptVersions?.includes(type)
            );

            if (alreadyOwned.length > 0) {
                return NextResponse.json({
                    message: `You already own these versions: ${alreadyOwned.join(', ')}`
                }, { status: 400 });
            }
        }

        // Create Stripe checkout session
        const stripeSession = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: 'usd',
                        product_data: {
                            name: `${prompt.title} - Bundle (${versionTypes.length} versions)`,
                            description: `Bundle includes: ${versionTypes.join(', ')}`,
                        },
                        unit_amount: Math.round(totalPrice * 100), // Convert to cents
                    },
                    quantity: 1,
                },
            ],
            mode: 'payment',
            success_url: `${process.env.NEXTAUTH_URL}/prompts/${promptId}?purchase=success&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.NEXTAUTH_URL}/prompts/${promptId}?purchase=canceled`,
            metadata: {
                promptId,
                userId: (session as { user?: { id: string } }).user?.id as string,
                versionTypes: JSON.stringify(versionTypes),
                purchaseType: 'bundle'
            },
        });

        return NextResponse.json({ sessionUrl: stripeSession.url });
    } catch (error) {
        console.error('Bundle purchase error:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}
