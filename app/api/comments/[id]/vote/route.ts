import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Comment from '@/models/Comment';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

/**
 * API route for voting on a comment (works/doesn't work)
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);

    if (!session) {
        return NextResponse.json({ message: 'Authentication required' }, { status: 401 });
    }

    await connectToDatabase();
    try {
        const { id } = await params;
        const { type } = await req.json(); // 'works' or 'notWorks'

        if (type !== 'works' && type !== 'notWorks') {
            return NextResponse.json({ message: 'Invalid vote type' }, { status: 400 });
        }

        const comment = await Comment.findById(id);

        if (!comment) {
            return NextResponse.json({ message: 'Comment not found' }, { status: 404 });
        }

        // Initialize votedUsers array if it doesn't exist (for backward compatibility)
        if (!comment.votedUsers) {
            comment.votedUsers = [];
        }

        // Check if user has already voted on this comment
        const existingVoteIndex = comment.votedUsers.findIndex(
            vote => vote.userId.toString() === session.user?.id
        );

        if (existingVoteIndex !== -1) {
            const existingVote = comment.votedUsers[existingVoteIndex];

            // If user clicks the same vote type, remove the vote (toggle off)
            if (existingVote.voteType === type) {
                // Remove the vote
                comment.votedUsers.splice(existingVoteIndex, 1);

                // Decrement the count
                if (type === 'works') {
                    comment.worksCount = Math.max(0, comment.worksCount - 1);
                } else {
                    comment.notWorksCount = Math.max(0, comment.notWorksCount - 1);
                }
            } else {
                // If user clicks different vote type, change the vote
                // First, decrement the old vote count
                if (existingVote.voteType === 'works') {
                    comment.worksCount = Math.max(0, comment.worksCount - 1);
                } else {
                    comment.notWorksCount = Math.max(0, comment.notWorksCount - 1);
                }

                // Update the vote type
                comment.votedUsers[existingVoteIndex].voteType = type;

                // Increment the new vote count
                if (type === 'works') {
                    comment.worksCount += 1;
                } else {
                    comment.notWorksCount += 1;
                }
            }
        } else {
            // User hasn't voted yet, add new vote
            comment.votedUsers.push({
                userId: session.user?.id,
                voteType: type
            });

            // Increment vote count
            if (type === 'works') {
                comment.worksCount += 1;
            } else {
                comment.notWorksCount += 1;
            }
        }

        await comment.save();

        // Find user's current vote status after the update
        const userCurrentVote = comment.votedUsers.find(
            vote => vote.userId.toString() === session.user?.id
        );

        const response = {
            ...JSON.parse(JSON.stringify(comment)),
            userVote: userCurrentVote ? userCurrentVote.voteType : null
        };

        return NextResponse.json(response, { status: 200 });
    } catch (error) {
        console.error('Error voting on comment:', error);
        return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
    }
}


