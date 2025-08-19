import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import User from '@/models/User';
import Prompt from '@/models/Prompt';
import Subscription from '@/models/Subscription ';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

/**
 * API route for fetching user-specific dashboard data
 */
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session || !session.user?.id) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  await connectToDatabase();
  try {
    const userId = session.user.id;
    const userRole = session.user.role;

    if (userRole === 'AI Expert') {
      // Fetch data for AI Expert
      const publishedPrompts = await Prompt.find({ creator: userId })
        .select('title images views purchases rating totalRatings')
        .lean();

      // Calculate monthly income (simplified: sum of all prompt prices * commission)
      // In a real app, this would involve payment gateway webhooks and more complex logic
      const monthlyIncome = publishedPrompts.reduce((sum, prompt) => {
        // Assuming 95% goes to expert (5% commission taken by platform)
        return sum + (prompt.price * prompt.purchases * 0.95);
      }, 0);

      // Placeholder for support requests (would be a separate model/collection)
      const supportRequests = []; // e.g., await SupportRequest.find({ expert: userId });

      // Aggregate prompt stats
      let totalViews = 0;
      let totalSales = 0;
      let totalRatingSum = 0;
      let totalRatingCount = 0;

      publishedPrompts.forEach(p => {
        totalViews += p.views;
        totalSales += p.purchases;
        if (p.rating && p.totalRatings) {
          totalRatingSum += p.rating * p.totalRatings;
          totalRatingCount += p.totalRatings;
        }
      });
      const averageRating = totalRatingCount > 0 ? totalRatingSum / totalRatingCount : 0;

      // Update user's rating and verification status if they're an AI expert
      const currentUser = await User.findById(userId);
      if (currentUser && currentUser.role === 'ai_expert') {
        const isVerified = averageRating >= 4.0 && totalRatingCount >= 5;
        await User.findByIdAndUpdate(userId, {
          rating: averageRating,
          totalRatings: totalRatingCount,
          isVerified: isVerified
        });
      }

      return NextResponse.json({
        monthlyIncome,
        publishedPrompts: JSON.parse(JSON.stringify(publishedPrompts)),
        supportRequests,
        promptStats: {
          totalViews,
          totalSales,
          averageRating: averageRating.toFixed(1),
        }
      }, { status: 200 });

    } else {
      // Fetch data for Normal User
      const user = await User.findById(userId)
        .populate({
          path: 'purchases',
          model: Prompt,
          select: 'title images price'
        })
        .lean();

      // Placeholder for liked prompts (would need a 'likes' array on User schema)
      const likedPrompts = []; // e.g., user.likedPrompts.populate('Prompt');

      return NextResponse.json({
        purchaseHistory: JSON.parse(JSON.stringify(user?.purchases || [])),
        likedPrompts: JSON.parse(JSON.stringify(likedPrompts)),
      }, { status: 200 });
    }
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}