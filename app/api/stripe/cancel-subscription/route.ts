import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { stripe } from '@/lib/stripe';
import connectToMongoDB from '@/lib/mongodb';
import User from '@/models/User';
import type { Session } from 'next-auth';

/**
 * Cancel user's subscription
 */
export async function POST() {
    try {
        const session = await getServerSession(authOptions) as Session | null;
        if (!session?.user?.id) {
            return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
        }

        await connectToMongoDB();

        // Find user and their subscription
        const user = await User.findById(session.user.id);
        if (!user) {
            return NextResponse.json({ message: 'User not found' }, { status: 404 });
        }

        if (!user.stripeSubscriptionId) {
            return NextResponse.json({ message: 'No active subscription found' }, { status: 400 });
        }

        // Cancel the subscription at period end
        const subscription = await stripe.subscriptions.update(
            user.stripeSubscriptionId,
            {
                cancel_at_period_end: true,
            }
        );

        // Update user status
        await User.findByIdAndUpdate(user._id, {
            stripeSubscriptionStatus: 'canceling',
        });

        return NextResponse.json({
            message: 'Subscription will be canceled at the end of the current period',
            subscription: {
                id: subscription.id,
                cancel_at_period_end: subscription.cancel_at_period_end,
                current_period_end: subscription.current_period_end,
            },
        });

    } catch (error) {
        console.error('Subscription cancellation error:', error);
        return NextResponse.json(
            { message: 'Failed to cancel subscription' },
            { status: 500 }
        );
    }
}
