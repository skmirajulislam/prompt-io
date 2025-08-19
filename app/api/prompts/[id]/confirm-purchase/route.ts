import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Purchase from '@/models/Purchase';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

/**
 * POST /api/prompts/[id]/confirm-purchase
 * Confirm purchase completion after payment
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);

    if (!session) {
        return NextResponse.json({ message: 'Authentication required' }, { status: 401 });
    }

    try {
        await connectToDatabase();
        const { id: promptId } = await params;
        const { purchaseId, versionType } = await request.json();

        // Find the pending purchase
        const purchase = await Purchase.findOne({
            _id: purchaseId,
            user: (session as { user?: { id: string } }).user?.id,
            prompt: promptId,
            status: 'pending'
        });

        if (!purchase) {
            return NextResponse.json({ message: 'Purchase not found or already processed' }, { status: 404 });
        }

        // Update purchase status to completed
        purchase.status = 'completed';
        await purchase.save();

        return NextResponse.json({
            message: 'Purchase confirmed successfully',
            versionType
        });

    } catch (error) {
        console.error('Error confirming purchase:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}
