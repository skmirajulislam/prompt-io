import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import connectToMongoDB from '@/lib/mongodb';
import User from '@/models/User';
import Prompt from '@/models/Prompt';
import type { Session } from 'next-auth';

/**
 * Update user verification status based on their prompts' ratings
 * This should be called periodically or when a prompt rating changes
 */
export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions) as Session | null;
        if (!session?.user?.id) {
            return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
        }

        await connectToMongoDB();

        const { userId } = await request.json();
        const targetUserId = userId || session.user.id;

        // Find the user
        const user = await User.findById(targetUserId);
        if (!user) {
            return NextResponse.json({ message: 'User not found' }, { status: 404 });
        }

        // Only AI experts can be verified
        if (user.role !== 'ai_expert') {
            return NextResponse.json({ message: 'Only AI experts can be verified' }, { status: 400 });
        }

        // Get all published prompts by this user
        const userPrompts = await Prompt.find({
            author: targetUserId,
            status: 'published'
        }).select('rating totalRatings');

        // Calculate average rating across all prompts
        let totalRatingSum = 0;
        let totalRatingCount = 0;

        userPrompts.forEach(prompt => {
            if (prompt.rating && prompt.totalRatings) {
                totalRatingSum += prompt.rating * prompt.totalRatings;
                totalRatingCount += prompt.totalRatings;
            }
        });

        const averageRating = totalRatingCount > 0 ? totalRatingSum / totalRatingCount : 0;
        const isVerified = averageRating >= 4.0 && totalRatingCount >= 5; // Need at least 5 total ratings

        // Update user's rating and verification status
        const updatedUser = await User.findByIdAndUpdate(
            targetUserId,
            {
                rating: averageRating,
                totalRatings: totalRatingCount,
                isVerified: isVerified
            },
            { new: true, select: 'name rating totalRatings isVerified role' }
        );

        return NextResponse.json({
            message: 'User verification status updated',
            user: {
                name: updatedUser.name,
                rating: updatedUser.rating,
                totalRatings: updatedUser.totalRatings,
                isVerified: updatedUser.isVerified,
                role: updatedUser.role
            }
        });

    } catch (error) {
        console.error('User verification update error:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}
