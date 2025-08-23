import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Prompt from '@/models/Prompt';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { validatePromptData, sanitizeInput } from '@/lib/validations';
import type { Session } from 'next-auth';

/**
 * API route for fetching and creating prompts
 */
export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');
    const search = searchParams.get('search') || '';
    const filter = searchParams.get('filter') || '';
    const sortBy = searchParams.get('sortBy') || 'newest';

    const skip = (page - 1) * limit;

    // Build query - show all prompts for marketplace discovery
    const query: Record<string, unknown> = {};

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } },
      ];
    }

    if (filter && filter !== 'all') {
      query.category = filter;
    }    // Build sort
    const sort: Record<string, 1 | -1> = {};
    switch (sortBy) {
      case 'newest':
        sort.createdAt = -1;
        break;
      case 'oldest':
        sort.createdAt = 1;
        break;
      case 'popular':
        sort.likes = -1;
        break;
      case 'top-rated':
        sort.rating = -1;
        sort.totalRatings = -1; // Secondary sort by number of ratings
        break;
      case 'most-rated':
        sort.totalRatings = -1;
        break;
      case 'price-low':
        sort.price = 1;
        break;
      case 'price-high':
        sort.price = -1;
        break;
      default:
        sort.createdAt = -1;
    }

    const prompts = await Prompt.find(query)
      .populate('creator', 'name email image')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean();

    // Transform prompts to ensure all required fields exist with defaults
    const transformedPrompts = prompts.map(prompt => ({
      ...prompt,
      rating: prompt.rating || 0,
      totalRatings: prompt.totalRatings || 0,
      views: prompt.views || 0,
      targetModels: prompt.targetModels || [],
      images: prompt.images || []
    }));

    const total = await Prompt.countDocuments(query);

    return NextResponse.json({
      prompts: transformedPrompts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('❌ Error fetching prompts:', error);

    // Return more specific error messages based on error type
    if (error instanceof Error) {
      if (error.message.includes('ENOTFOUND') || error.message.includes('querySrv')) {
        return NextResponse.json(
          { error: 'Database connection failed. Please check your MongoDB connection string.' },
          { status: 503 }
        );
      }
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions) as Session | null;

  if (!session?.user || session.user.role !== 'AI Expert') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  await connectToDatabase();
  try {
    const { title, description, promptText, price, images, targetModels, category } = await request.json();

    // Sanitize inputs
    const sanitizedTitle = sanitizeInput(title);
    const sanitizedDescription = sanitizeInput(description);
    const sanitizedPromptText = sanitizeInput(promptText);
    const sanitizedCategory = sanitizeInput(category);

    // Validate inputs
    const validation = validatePromptData({
      title: sanitizedTitle,
      description: sanitizedDescription,
      promptText: sanitizedPromptText,
      price,
      targetModels,
      category: sanitizedCategory
    });

    if (!validation.isValid) {
      return NextResponse.json({ message: validation.errors.join(', ') }, { status: 400 });
    }

    const newPrompt = await Prompt.create({
      title: sanitizedTitle,
      description: sanitizedDescription,
      content: sanitizedPromptText, // Use 'content' instead of 'promptText'
      creator: session.user.id, // Use 'creator' instead of 'author'
      category: sanitizedCategory || 'general', // Add category field
      price: price || 0,
      images: images || [],
      tags: targetModels || [], // Map targetModels to tags
    });

    return NextResponse.json({ message: 'Prompt published successfully', prompt: JSON.parse(JSON.stringify(newPrompt)) }, { status: 201 });
  } catch (error) {
    console.error('Error publishing prompt:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}