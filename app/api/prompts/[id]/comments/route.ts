import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Comment from '@/models/Comment';
import Prompt from '@/models/Prompt';
import User from '@/models/User';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { sanitizeInput } from '@/lib/validations';

/**
 * API route for posting comments on a specific prompt
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);

    if (!session) {
        return NextResponse.json({ message: 'Authentication required' }, { status: 401 });
    }

    await connectToDatabase();
    try {
        const { id: promptId } = await params;
        const { text } = await req.json();

        // Sanitize input
        const sanitizedText = sanitizeInput(text);

        if (!sanitizedText) {
            return NextResponse.json({ message: 'Comment text cannot be empty' }, { status: 400 });
        }
        if (sanitizedText.length > 500) {
            return NextResponse.json({ message: 'Comment cannot exceed 500 characters' }, { status: 400 });
        }

        const prompt = await Prompt.findById(promptId);
        if (!prompt) {
            return NextResponse.json({ message: 'Prompt not found' }, { status: 404 });
        }

        // Check if user is the creator of the prompt (only creators can access their prompts)
        const isCreator = (session as { user?: { id: string } }).user?.id === prompt.creator.toString();
        if (!isCreator) {
            return NextResponse.json({
                message: 'Access denied. Only the creator can access this prompt.'
            }, { status: 403 });
        }

        const newComment = await Comment.create({
            author: (session as { user?: { id: string } }).user?.id,
            prompt: promptId,
            text: sanitizedText,
        });

        // No need to add comment to prompt's comments array - relationship is maintained via Comment.prompt reference

        // Populate author details for the response
        const populatedComment = await newComment.populate({
            path: 'author',
            model: User,
            select: '_id name avatar role'
        });

        return NextResponse.json(JSON.parse(JSON.stringify(populatedComment)), { status: 201 });
    } catch (error) {
        console.error('Error posting comment:', error);
        return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
    }
}

/**
 * GET /api/prompts/[id]/comments
 * Fetch all comments for a specific prompt
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        await connectToDatabase();
        const { id } = await params;

        const comments = await Comment.find({ prompt: id })
            .populate({
                path: 'author',
                model: User,
                select: '_id name avatar role'
            })
            .sort({ createdAt: -1 })
            .lean();

        return NextResponse.json(JSON.parse(JSON.stringify(comments)));
    } catch (error) {
        console.error('Error fetching comments:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}