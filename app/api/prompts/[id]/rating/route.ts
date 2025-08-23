import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import connectToMongoDB from '@/lib/mongodb';
import Rating from '@/models/Rating';
import Prompt from '@/models/Prompt';
import User from '@/models/User';
import type { Session } from 'next-auth';

/**
 * Submit or update a rating for a prompt
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await getServerSession(authOptions) as Session | null;
        if (!session?.user?.id) {
            return NextResponse.json({ message: 'Authentication required' }, { status: 401 });
        }

        await connectToMongoDB();

        const { id: promptId } = await params;
        const { rating } = await request.json();

        // Validate rating
        if (!rating || rating < 1 || rating > 5 || !Number.isInteger(rating)) {
            return NextResponse.json({
                message: 'Rating must be a whole number between 1 and 5'
            }, { status: 400 });
        }

        // Check if prompt exists
        const prompt = await Prompt.findById(promptId);
        if (!prompt) {
            return NextResponse.json({ message: 'Prompt not found' }, { status: 404 });
        }

        // Check if user is the creator of the prompt (only creators can access their prompts)
        const isCreator = session.user.id === prompt.creator.toString();
        if (!isCreator) {
            return NextResponse.json({
                message: 'Access denied. Only the creator can access this prompt.'
            }, { status: 403 });
        }

        // Prevent users from rating their own prompts
        if (prompt.creator.toString() === session.user.id) {
            return NextResponse.json({
                message: 'You cannot rate your own prompt'
            }, { status: 403 });
        }

        // Create or update rating (upsert)
        const existingRating = await Rating.findOneAndUpdate(
            { user: session.user.id, prompt: promptId },
            { rating: rating },
            { new: true, upsert: true }
        );

        // Recalculate prompt's average rating
        await updatePromptRating(promptId);

        // If user is an AI expert, update their verification status
        const user = await User.findById(session.user.id);
        if (user && user.role === 'ai_expert') {
            await updateUserVerificationStatus(session.user.id);
        }

        return NextResponse.json({
            message: existingRating.createdAt === existingRating.updatedAt
                ? 'Rating submitted successfully'
                : 'Rating updated successfully',
            rating: {
                id: existingRating._id,
                rating: existingRating.rating,
                user: session.user.id,
                prompt: promptId
            }
        });

    } catch (error: unknown) {
        console.error('Rating submission error:', error);

        // Handle duplicate key error (race condition)
        if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
            return NextResponse.json({
                message: 'Rating already exists for this prompt'
            }, { status: 409 });
        }

        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}

/**
 * Get user's rating for a specific prompt
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        await connectToMongoDB();

        const { id: promptId } = await params;
        const { searchParams } = new URL(request.url);
        const userId = searchParams.get('userId');

        // If userId is provided, get that user's rating; otherwise get current user's rating
        let targetUserId = userId;

        if (!targetUserId) {
            const session = await getServerSession(authOptions) as Session | null;
            if (!session?.user?.id) {
                return NextResponse.json({ message: 'Authentication required' }, { status: 401 });
            }
            targetUserId = session.user.id;
        }

        const userRating = await Rating.findOne({
            user: targetUserId,
            prompt: promptId
        });

        return NextResponse.json({
            rating: userRating ? userRating.rating : null,
            hasRated: !!userRating
        });

    } catch (error) {
        console.error('Get rating error:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}

/**
 * Delete user's rating for a prompt
 */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await getServerSession(authOptions) as Session | null;
        if (!session?.user?.id) {
            return NextResponse.json({ message: 'Authentication required' }, { status: 401 });
        }

        await connectToMongoDB();

        const { id: promptId } = await params;

        const deletedRating = await Rating.findOneAndDelete({
            user: session.user.id,
            prompt: promptId
        });

        if (!deletedRating) {
            return NextResponse.json({
                message: 'No rating found to delete'
            }, { status: 404 });
        }

        // Recalculate prompt's average rating
        await updatePromptRating(promptId);

        // If user is an AI expert, update their verification status
        const user = await User.findById(session.user.id);
        if (user && user.role === 'ai_expert') {
            await updateUserVerificationStatus(session.user.id);
        }

        return NextResponse.json({
            message: 'Rating deleted successfully'
        });

    } catch (error) {
        console.error('Delete rating error:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}

/**
 * Helper function to recalculate and update prompt's average rating
 */
async function updatePromptRating(promptId: string) {
    try {
        const ratings = await Rating.find({ prompt: promptId });

        if (ratings.length === 0) {
            // No ratings, reset to 0
            await Prompt.findByIdAndUpdate(promptId, {
                rating: 0,
                totalRatings: 0
            });
            return;
        }

        const totalRating = ratings.reduce((sum, rating) => sum + rating.rating, 0);
        const averageRating = totalRating / ratings.length;

        await Prompt.findByIdAndUpdate(promptId, {
            rating: Math.round(averageRating * 10) / 10, // Round to 1 decimal place
            totalRatings: ratings.length
        });

    } catch (error) {
        console.error('Error updating prompt rating:', error);
    }
}

/**
 * Helper function to update AI expert verification status based on their prompts' ratings
 */
async function updateUserVerificationStatus(userId: string) {
    try {
        // Get all prompts by this user
        const userPrompts = await Prompt.find({
            creator: userId,
            totalRatings: { $gte: 1 } // Only consider prompts with at least 1 rating
        }).select('rating totalRatings');

        if (userPrompts.length === 0) {
            return; // No rated prompts
        }

        // Calculate weighted average rating across all prompts
        let totalWeightedRating = 0;
        let totalRatingCount = 0;

        userPrompts.forEach(prompt => {
            totalWeightedRating += prompt.rating * prompt.totalRatings;
            totalRatingCount += prompt.totalRatings;
        });

        const overallAverageRating = totalRatingCount > 0 ? totalWeightedRating / totalRatingCount : 0;
        const isVerified = overallAverageRating >= 4.0 && totalRatingCount >= 5;

        // Update user's rating and verification status
        await User.findByIdAndUpdate(userId, {
            rating: Math.round(overallAverageRating * 10) / 10,
            totalRatings: totalRatingCount,
            isVerified: isVerified
        });

    } catch (error) {
        console.error('Error updating user verification status:', error);
    }
}
