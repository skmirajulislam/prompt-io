import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Prompt from '@/models/Prompt';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

/**
 * PUT /api/prompts/[id]/versions
 * Update prompt versions (AI Expert only)
 */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);

    if (!session) {
        return NextResponse.json({ message: 'Authentication required' }, { status: 401 });
    }

    try {
        await connectToDatabase();
        const { id: promptId } = await params;
        const { versions } = await request.json();

        // Check if the prompt exists and belongs to the user
        const prompt = await Prompt.findById(promptId);
        if (!prompt) {
            return NextResponse.json({ message: 'Prompt not found' }, { status: 404 });
        }

        if (prompt.creator.toString() !== session.user?.id) {
            return NextResponse.json({ message: 'Unauthorized - You can only edit your own prompts' }, { status: 403 });
        }

        // Validate versions
        if (!Array.isArray(versions)) {
            return NextResponse.json({ message: 'Versions must be an array' }, { status: 400 });
        }

        // Ensure general prompt exists and is required
        const generalVersion = versions.find(v => v.type === 'general');
        if (!generalVersion) {
            return NextResponse.json({ message: 'General prompt version is required' }, { status: 400 });
        }

        if (!generalVersion.isRequired) {
            return NextResponse.json({ message: 'General prompt must be required' }, { status: 400 });
        }

        // Validate each version
        for (const version of versions) {
            if (!version.type || !version.content || typeof version.price !== 'number') {
                return NextResponse.json({ message: 'Invalid version data' }, { status: 400 });
            }

            if (version.price < 0) {
                return NextResponse.json({ message: 'Price cannot be negative' }, { status: 400 });
            }

            if (!['general', 'zero-shot', 'few-shot', 'chain-of-thought', 'json'].includes(version.type)) {
                return NextResponse.json({ message: 'Invalid version type' }, { status: 400 });
            }
        }

        // Update the prompt with new versions
        await Prompt.findByIdAndUpdate(promptId, {
            promptVersions: versions,
            // Update the main content and price from general version for backward compatibility
            content: generalVersion.content,
            price: generalVersion.price
        });

        return NextResponse.json({ message: 'Versions updated successfully' });
    } catch (error) {
        console.error('Error updating prompt versions:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}
