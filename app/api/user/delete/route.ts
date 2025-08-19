import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import connectToMongoDB from '@/lib/mongodb';
import User from '@/models/User';
import Prompt from '@/models/Prompt';
import type { Session } from 'next-auth';

/**
 * Delete user account and all associated data
 */
export async function DELETE() {
    try {
        const session = await getServerSession(authOptions) as Session | null;
        if (!session?.user?.id) {
            return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
        }

        await connectToMongoDB();

        const userId = session.user.id;

        // Start a transaction to ensure data consistency
        // Note: In a production app, you'd want to use MongoDB transactions
        // For now, we'll delete in order to maintain referential integrity

        // 1. Delete all prompts created by the user (cascading delete)
        await Prompt.deleteMany({ creator: userId });

        // 2. Remove user from any prompt likes/favorites
        await Prompt.updateMany(
            { likes: userId },
            { $pull: { likes: userId } }
        );

        // 3. Delete the user account
        const deletedUser = await User.findByIdAndDelete(userId);

        if (!deletedUser) {
            return NextResponse.json({ message: 'User not found' }, { status: 404 });
        }

        return NextResponse.json({
            message: 'Account deleted successfully',
            deletedData: {
                userAccount: true,
                promptsDeleted: true,
                likesRemoved: true
            }
        });

    } catch (error) {
        console.error('Account deletion error:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}
