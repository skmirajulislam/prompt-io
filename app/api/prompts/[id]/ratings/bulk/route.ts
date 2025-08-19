import { NextRequest, NextResponse } from 'next/server';
import connectToMongoDB from '@/lib/mongodb';
import Rating from '@/models/Rating';

/**
 * GET /api/prompts/[id]/ratings/bulk
 * Get multiple users' ratings for a specific prompt
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        await connectToMongoDB();

        const { id: promptId } = await params;
        const { userIds } = await request.json();

        if (!userIds || !Array.isArray(userIds)) {
            return NextResponse.json({ message: 'userIds array is required' }, { status: 400 });
        }

        // Get all ratings for these users and this prompt
        const ratings = await Rating.find({
            user: { $in: userIds },
            prompt: promptId
        }).select('user rating').lean();

        // Convert to a map for easy lookup
        const ratingsMap: { [userId: string]: number } = {};
        ratings.forEach(rating => {
            ratingsMap[rating.user.toString()] = rating.rating;
        });

        return NextResponse.json({ ratings: ratingsMap });

    } catch (error) {
        console.error('Bulk ratings fetch error:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}
