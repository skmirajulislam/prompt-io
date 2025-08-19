import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Prompt from '@/models/Prompt';
import User from '@/models/User';
import Comment from '@/models/Comment';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import type { Session } from 'next-auth';

/**
 * API route for fetching a single prompt by ID
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
    await connectToDatabase();
    try {
        const { id } = await params;

        const prompt = await Prompt.findById(id)
            .populate({
                path: 'author',
                model: User,
                select: 'name role avatar'
            })
            .populate({
                path: 'comments',
                model: Comment,
                populate: {
                    path: 'author',
                    model: User,
                    select: 'name avatar'
                }
            })
            .lean();

        if (!prompt) {
            return NextResponse.json({ message: 'Prompt not found' }, { status: 404 });
        }

        // Increment view count
        await Prompt.findByIdAndUpdate(id, { $inc: { views: 1 } });

        return NextResponse.json({ prompt: JSON.parse(JSON.stringify(prompt)) }, { status: 200 });
    } catch (error) {
        console.error('Error fetching prompt by ID:', error);
        return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
    }
}

/**
 * Delete a specific prompt (with cascading deletes)
 */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await getServerSession(authOptions) as Session | null;
        if (!session?.user?.id) {
            return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
        }

        await connectToDatabase();

        const { id } = await params;

        // Find the prompt first to verify ownership
        const prompt = await Prompt.findById(id);
        if (!prompt) {
            return NextResponse.json({ message: 'Prompt not found' }, { status: 404 });
        }

        // Verify the user owns this prompt
        if (prompt.creator.toString() !== session.user.id) {
            return NextResponse.json({ message: 'Forbidden: You can only delete your own prompts' }, { status: 403 });
        }

        // Delete the prompt (this will cascade delete related data like purchases, analytics, etc.)
        await Prompt.findByIdAndDelete(id);

        // Delete related comments
        await Comment.deleteMany({ promptId: id });

        return NextResponse.json({
            message: 'Prompt deleted successfully',
            promptId: id
        });

    } catch (error) {
        console.error('Error deleting prompt:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}