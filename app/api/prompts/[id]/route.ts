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
        const session = await getServerSession(authOptions) as Session | null;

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
 * Update a specific prompt (only by creator)
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await getServerSession(authOptions) as Session | null;
        if (!session?.user?.id) {
            return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
        }

        await connectToDatabase();

        const { id } = await params;
        const updateData = await req.json();

        // Find the prompt first to verify ownership
        const prompt = await Prompt.findById(id);
        if (!prompt) {
            return NextResponse.json({ message: 'Prompt not found' }, { status: 404 });
        }

        // Verify the user owns this prompt
        if (prompt.creator.toString() !== session.user.id) {
            return NextResponse.json({
                message: 'Forbidden: You can only edit your own prompts'
            }, { status: 403 });
        }

        // Validate update data
        const allowedUpdates = ['title', 'description', 'content', 'price', 'category', 'tags', 'targetModels'];
        const updates: Record<string, unknown> = {};

        for (const key of allowedUpdates) {
            if (key in updateData) {
                updates[key] = updateData[key];
            }
        }

        // Additional validation
        if (updates.title && (typeof updates.title !== 'string' || updates.title.length > 100)) {
            return NextResponse.json({
                message: 'Title must be a string with maximum 100 characters'
            }, { status: 400 });
        }

        if (updates.description && (typeof updates.description !== 'string' || updates.description.length > 500)) {
            return NextResponse.json({
                message: 'Description must be a string with maximum 500 characters'
            }, { status: 400 });
        }

        if (updates.price !== undefined && (typeof updates.price !== 'number' || updates.price < 0 || updates.price > 10)) {
            return NextResponse.json({
                message: 'Price must be a number between 0 and 10'
            }, { status: 400 });
        }

        // Update the prompt
        const updatedPrompt = await Prompt.findByIdAndUpdate(
            id,
            {
                ...updates,
                updatedAt: new Date()
            },
            {
                new: true,
                runValidators: true
            }
        ).populate({
            path: 'creator',
            model: User,
            select: 'name role avatar'
        });

        return NextResponse.json({
            message: 'Prompt updated successfully',
            prompt: JSON.parse(JSON.stringify(updatedPrompt))
        });

    } catch (error) {
        console.error('Error updating prompt:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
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