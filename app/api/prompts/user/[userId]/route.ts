import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import connectToMongoDB from '@/lib/mongodb';
import Prompt from '@/models/Prompt';
import type { Session } from 'next-auth';

/**
 * Get prompts created by a specific user
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ userId: string }> }
) {
    try {
        const session = await getServerSession(authOptions) as Session | null;
        if (!session?.user?.id) {
            return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
        }

        await connectToMongoDB();

        const { userId } = await params;

        // Ensure user can only fetch their own prompts
        if (session.user.id !== userId) {
            return NextResponse.json({ message: 'Forbidden: Can only access your own prompts' }, { status: 403 });
        }

        const prompts = await Prompt.find({ creator: userId })
            .populate('creator', 'name email image')
            .select('title description price createdAt likes downloads targetModels category creator')
            .sort({ createdAt: -1 })
            .lean();

        // Transform the data to match the expected format
        const transformedPrompts = prompts.map((prompt) => ({
            _id: prompt._id?.toString() || '',
            title: prompt.title || '',
            description: prompt.description || '',
            price: prompt.price || 0,
            createdAt: prompt.createdAt || new Date(),
            likes: Array.isArray(prompt.likes) ? prompt.likes.length : 0,
            downloads: prompt.downloads || 0,
            targetModels: prompt.targetModels || [],
            category: prompt.category || '',
            creator: prompt.creator,
            rating: prompt.rating || 0,
            totalRatings: prompt.totalRatings || 0,
            views: prompt.views || 0,
            images: prompt.images || []
        }));

        return NextResponse.json({
            prompts: transformedPrompts,
            count: transformedPrompts.length
        });

    } catch (error) {
        console.error('Error fetching user prompts:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}
