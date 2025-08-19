import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Prompt from '@/models/Prompt';
import Purchase from '@/models/Purchase';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { stripe } from '@/lib/stripe';

/**
 * POST /api/prompts/[id]/purchase-version
 * Initiate purchase for a specific prompt version
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);

    if (!session) {
        return NextResponse.json({ message: 'Authentication required' }, { status: 401 });
    }

    try {
        await connectToDatabase();
        const { id: promptId } = await params;
        const { versionType, price } = await request.json();

        // Check if prompt exists
        const prompt = await Prompt.findById(promptId);
        if (!prompt) {
            return NextResponse.json({ message: 'Prompt not found' }, { status: 404 });
        }

        console.log('Prompt found:', {
            id: prompt._id,
            title: prompt.title,
            price: prompt.price,
            hasVersions: !!prompt.promptVersions && prompt.promptVersions.length > 0
        });

        // Check if user already purchased this version
        const existingPurchase = await Purchase.findOne({
            user: (session as { user?: { id: string } }).user?.id,
            prompt: promptId,
            promptVersions: versionType,
            status: 'completed'
        });

        if (existingPurchase) {
            return NextResponse.json({ message: 'Version already purchased' }, { status: 400 });
        }

        // Validate version exists and price matches
        const promptVersions = prompt.promptVersions || [];
        console.log('Available versions:', promptVersions);
        console.log('Looking for version type:', versionType);
        console.log('Request price:', price);

        let version = promptVersions.find((v: { type: string; price: number }) => v.type === versionType);

        // If no promptVersions exist or looking for 'general', use the main prompt data
        if (!version && (versionType === 'general' || promptVersions.length === 0)) {
            version = {
                type: 'general',
                content: prompt.content,
                price: prompt.price || 0,
                isRequired: true,
                isPublicAccess: false
            };
            console.log('Using fallback general version:', version);
        }

        if (!version) {
            console.log('Version not found. Available versions:', promptVersions.map((v: { type: string }) => v.type));
            return NextResponse.json({
                message: 'Version not found',
                availableVersions: promptVersions.map((v: { type: string }) => v.type),
                requestedVersion: versionType
            }, { status: 404 });
        }

        console.log('Found version:', version);

        if (Math.abs(version.price - price) > 0.01) { // Allow for small floating point differences
            console.log('Price mismatch:', { versionPrice: version.price, requestPrice: price });
            return NextResponse.json({
                message: 'Price mismatch',
                expectedPrice: version.price,
                providedPrice: price
            }, { status: 400 });
        }

        // Create Stripe checkout session for individual version purchase
        const stripeSession = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: 'usd',
                        product_data: {
                            name: `${prompt.title} - ${versionType} Version`,
                            description: `Single version purchase: ${versionType}`,
                        },
                        unit_amount: Math.round(version.price * 100), // Convert to cents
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
                versionType,
                purchaseType: 'single-version',
                price: version.price.toString()
            },
        });

        return NextResponse.json({ sessionUrl: stripeSession.url });

    } catch (error) {
        console.error('Error initiating purchase:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}
