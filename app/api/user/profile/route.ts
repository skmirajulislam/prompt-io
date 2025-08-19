import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import connectToMongoDB from '@/lib/mongodb';
import User from '@/models/User';
import type { Session } from 'next-auth';

/**
 * Get user profile information
 */
export async function GET() {
    try {
        const session = await getServerSession(authOptions) as Session | null;
        if (!session?.user?.id) {
            return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
        }

        await connectToMongoDB();

        const user = await User.findById(session.user.id)
            .select('name email about expertise techStack role rating totalRatings isVerified');

        if (!user) {
            return NextResponse.json({ message: 'User not found' }, { status: 404 });
        }

        return NextResponse.json({
            user: {
                name: user.name,
                email: user.email,
                about: user.about || '',
                expertise: user.expertise || '',
                techStack: user.techStack || '',
                role: user.role,
                rating: user.rating,
                totalRatings: user.totalRatings,
                isVerified: user.isVerified
            }
        });

    } catch (error) {
        console.error('Profile fetch error:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}

/**
 * Update user profile information
 */
export async function PUT(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions) as Session | null;
        if (!session?.user?.id) {
            return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
        }

        const { name, email, about, expertise, techStack } = await request.json();

        if (!name || !email) {
            return NextResponse.json({ message: 'Name and email are required' }, { status: 400 });
        }

        // Validate email format
        const emailRegex = /^\S+@\S+$/i;
        if (!emailRegex.test(email)) {
            return NextResponse.json({ message: 'Invalid email format' }, { status: 400 });
        }

        await connectToMongoDB();

        const userId = session.user.id;

        // Check if email is already taken by another user
        const existingUser = await User.findOne({
            email: email.toLowerCase(),
            _id: { $ne: userId }
        });

        if (existingUser) {
            return NextResponse.json({ message: 'Email is already taken' }, { status: 400 });
        }

        // Update user profile
        const updateData: {
            name: string;
            email: string;
            about?: string;
            expertise?: string;
            techStack?: string;
        } = {
            name: name.trim(),
            email: email.toLowerCase().trim()
        };

        // Add optional fields if provided
        if (about !== undefined) {
            updateData.about = about.trim();
        }
        if (expertise !== undefined) {
            updateData.expertise = expertise.trim();
        }
        if (techStack !== undefined) {
            updateData.techStack = techStack.trim();
        }

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            updateData,
            { new: true, select: 'name email about expertise techStack role' }
        );

        if (!updatedUser) {
            return NextResponse.json({ message: 'User not found' }, { status: 404 });
        }

        return NextResponse.json({
            message: 'Profile updated successfully',
            user: {
                name: updatedUser.name,
                email: updatedUser.email,
                about: updatedUser.about,
                expertise: updatedUser.expertise,
                techStack: updatedUser.techStack,
                role: updatedUser.role
            }
        });

    } catch (error) {
        console.error('Profile update error:', error);
        return NextResponse.json(
            { message: 'Internal server error' },
            { status: 500 }
        );
    }
}
