import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Purchase from '@/models/Purchase';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

/**
 * GET /api/prompts/[id]/purchases
 * Get user's purchased versions for a specific prompt
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);

    if (!session) {
        return NextResponse.json({ message: 'Authentication required' }, { status: 401 });
    }

    try {
        await connectToDatabase();
        const { id: promptId } = await params;

        const purchase = await Purchase.findOne({
            user: session.user?.id,
            prompt: promptId,
            status: 'completed'
        }).lean();

        const purchasedVersions = (purchase as { promptVersions?: string[] })?.promptVersions || [];

        return NextResponse.json({ purchasedVersions });
    } catch (error) {
        console.error('Error fetching user purchases:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}
