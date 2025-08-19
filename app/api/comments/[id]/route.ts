import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Comment from '@/models/Comment';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

/**
 * API route for updating a comment
 */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);

    if (!session) {
        return NextResponse.json({ message: 'Authentication required' }, { status: 401 });
    }

    await connectToDatabase();
    try {
        const { id } = await params;
        const { text } = await req.json();

        if (!text || typeof text !== 'string' || text.trim().length === 0) {
            return NextResponse.json({ message: 'Comment text is required' }, { status: 400 });
        }

        if (text.length > 500) {
            return NextResponse.json({ message: 'Comment cannot exceed 500 characters' }, { status: 400 });
        }

        const comment = await Comment.findById(id).populate('author', 'name avatar');

        if (!comment) {
            return NextResponse.json({ message: 'Comment not found' }, { status: 404 });
        }

        // Check if the user is the author of the comment
        if (comment.author._id.toString() !== (session as { user?: { id?: string } }).user?.id) {
            return NextResponse.json({ message: 'You can only edit your own comments' }, { status: 403 });
        }

        comment.text = text.trim();
        await comment.save();

        return NextResponse.json(JSON.parse(JSON.stringify(comment)), { status: 200 });
    } catch (error) {
        console.error('Error updating comment:', error);
        return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
    }
}

/**
 * API route for deleting a comment
 */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);

    if (!session) {
        return NextResponse.json({ message: 'Authentication required' }, { status: 401 });
    }

    await connectToDatabase();
    try {
        const { id } = await params;

        const comment = await Comment.findById(id);

        if (!comment) {
            return NextResponse.json({ message: 'Comment not found' }, { status: 404 });
        }

        // Check if the user is the author of the comment
        if (comment.author.toString() !== (session as { user?: { id?: string } }).user?.id) {
            return NextResponse.json({ message: 'You can only delete your own comments' }, { status: 403 });
        }

        await Comment.findByIdAndDelete(id);

        return NextResponse.json({ message: 'Comment deleted successfully' }, { status: 200 });
    } catch (error) {
        console.error('Error deleting comment:', error);
        return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
    }
}
