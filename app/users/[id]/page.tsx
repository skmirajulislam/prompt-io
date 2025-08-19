import { notFound } from 'next/navigation';
import connectToDatabase from '@/lib/mongodb';
import User from '@/models/User';
import Prompt from '@/models/Prompt';
import Comment from '@/models/Comment';
import { Star, FileText, MessageSquare, Mail, User as UserIcon, Crown } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

interface UserProfilePageProps {
    params: Promise<{ id: string }>;
}

interface PromptData {
    _id: string;
    title: string;
    rating?: number;
    totalRatings?: number;
    price: number;
    images?: string[];
    views: number;
    purchases?: number;
    createdAt: string;
}

interface CommentData {
    _id: string;
    text: string;
    createdAt: string;
    prompt: {
        _id: string;
        title: string;
        images?: string[];
    };
}

/**
 * Fetches user data and their activity
 * @param id - The ID of the user to fetch
 * @returns The user data and their activity, or null if not found
 */
async function getUserProfile(id: string) {
    await connectToDatabase();
    try {
        const user = await User.findById(id).lean();

        if (!user) {
            return null;
        }

        let userActivity = {};

        if (user.role === 'AI Expert') {
            // For AI Experts, get their published prompts
            const publishedPrompts = await Prompt.find({ creator: user._id })
                .select('title rating totalRatings price images views targetModels createdAt')
                .lean();

            // Calculate average rating and total stats
            let totalRatingSum = 0;
            let totalRatingCount = 0;
            let totalSales = 0;
            let totalViews = 0;

            publishedPrompts.forEach(prompt => {
                if (prompt.rating && prompt.totalRatings) {
                    totalRatingSum += prompt.rating * prompt.totalRatings;
                    totalRatingCount += prompt.totalRatings;
                }
                totalSales += prompt.purchases || 0;
                totalViews += prompt.views || 0;
            });

            const averageRating = totalRatingCount > 0 ? totalRatingSum / totalRatingCount : 0;

            userActivity = {
                type: 'expert',
                prompts: publishedPrompts,
                stats: {
                    averageRating,
                    totalPublished: publishedPrompts.length,
                    totalSales,
                    totalViews,
                    totalRatings: totalRatingCount
                }
            };
        } else {
            // For Normal Users, get their comments and purchased prompts
            const userComments = await Comment.find({ author: user._id })
                .populate({
                    path: 'prompt',
                    model: Prompt,
                    select: 'title images'
                })
                .sort({ createdAt: -1 })
                .limit(10)
                .lean();

            userActivity = {
                type: 'user',
                comments: userComments,
                stats: {
                    totalComments: await Comment.countDocuments({ author: user._id }),
                    totalPurchases: user.purchases?.length || 0
                }
            };
        }

        return JSON.parse(JSON.stringify({
            ...user,
            activity: userActivity
        }));
    } catch (error) {
        console.error('Error fetching user profile:', error);
        return null;
    }
}

/**
 * User profile page - works for both AI Experts and Normal Users
 */
export default async function UserProfilePage({ params }: UserProfilePageProps) {
    const { id } = await params;
    const userProfile = await getUserProfile(id);
    const session = await getServerSession(authOptions);

    if (!userProfile) {
        notFound();
    }

    const isOwnProfile = session?.user?.id === userProfile._id;
    const isAIExpert = userProfile.role === 'AI Expert';

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 lg:p-10">
                {/* User Header */}
                <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8 mb-10">
                    <div className="w-32 h-32 relative rounded-full overflow-hidden bg-primary-600 flex items-center justify-center text-white text-5xl font-bold flex-shrink-0">
                        {userProfile.avatar ? (
                            <Image src={userProfile.avatar} alt={userProfile.name} fill className="object-cover" />
                        ) : (
                            userProfile.name?.charAt(0).toUpperCase()
                        )}
                    </div>
                    <div className="text-center md:text-left">
                        <div className="flex items-center justify-center md:justify-start space-x-2 mb-2">
                            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
                                {userProfile.name}
                            </h1>
                            {isAIExpert && (
                                <Crown className="w-8 h-8 text-yellow-500" />
                            )}
                        </div>
                        <p className="text-xl text-primary-600 dark:text-primary-400 mb-4">
                            {isAIExpert ? 'AI Expert / Prompt Engineer' : 'Community Member'}
                        </p>
                        <div className="flex items-center justify-center md:justify-start space-x-6 text-gray-600 dark:text-gray-400">
                            <div className="flex items-center space-x-2">
                                <UserIcon className="w-5 h-5" />
                                <span>Joined {new Date(userProfile.createdAt).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'long'
                                })}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* User Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-10">
                    {isAIExpert ? (
                        <>
                            <div className="text-center">
                                <div className="flex items-center justify-center space-x-1 mb-2">
                                    <Star className="w-5 h-5 text-yellow-400 fill-current" />
                                    <span className="text-2xl font-bold text-gray-900 dark:text-white">
                                        {userProfile.activity.stats.averageRating.toFixed(1)}
                                    </span>
                                </div>
                                <p className="text-gray-600 dark:text-gray-400">Average Rating</p>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                                    {userProfile.activity.stats.totalPublished}
                                </div>
                                <p className="text-gray-600 dark:text-gray-400">Prompts Published</p>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                                    {userProfile.activity.stats.totalViews.toLocaleString()}
                                </div>
                                <p className="text-gray-600 dark:text-gray-400">Total Views</p>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                                    {userProfile.activity.stats.totalRatings}
                                </div>
                                <p className="text-gray-600 dark:text-gray-400">Total Ratings</p>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="text-center">
                                <div className="flex items-center justify-center space-x-1 mb-2">
                                    <MessageSquare className="w-5 h-5 text-blue-500" />
                                    <span className="text-2xl font-bold text-gray-900 dark:text-white">
                                        {userProfile.activity.stats.totalComments}
                                    </span>
                                </div>
                                <p className="text-gray-600 dark:text-gray-400">Comments Posted</p>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                                    {userProfile.activity.stats.totalPurchases}
                                </div>
                                <p className="text-gray-600 dark:text-gray-400">Prompts Purchased</p>
                            </div>
                        </>
                    )}
                </div>

                {/* About Section */}
                {userProfile.about && (
                    <div className="mb-10">
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">About</h2>
                        <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                            {userProfile.about}
                        </p>
                    </div>
                )}

                {/* Activity Section */}
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                        {isAIExpert ? 'Published Prompts' : 'Recent Activity'}
                    </h2>

                    {isAIExpert ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {userProfile.activity.prompts?.length > 0 ? (
                                userProfile.activity.prompts.map((prompt: PromptData) => (
                                    <Link key={prompt._id} href={`/prompts/${prompt._id}`} className="block bg-gray-50 dark:bg-gray-700 rounded-lg p-4 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
                                        <div className="aspect-video bg-gray-200 dark:bg-gray-600 rounded-lg mb-3">
                                            {prompt.images?.[0] && (
                                                <Image
                                                    src={prompt.images[0]}
                                                    alt={prompt.title}
                                                    width={300}
                                                    height={200}
                                                    className="w-full h-full object-cover rounded-lg"
                                                />
                                            )}
                                        </div>
                                        <h3 className="font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2">
                                            {prompt.title}
                                        </h3>
                                        <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
                                            <div className="flex items-center space-x-1">
                                                <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                                <span>{prompt.rating?.toFixed(1) || '0.0'}</span>
                                                <span>({prompt.totalRatings || 0})</span>
                                            </div>
                                            <span>${prompt.price}</span>
                                        </div>
                                    </Link>
                                ))
                            ) : (
                                <div className="col-span-full text-center py-12">
                                    <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                                    <p className="text-gray-600 dark:text-gray-400">No prompts published yet</p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {userProfile.activity.comments?.length > 0 ? (
                                userProfile.activity.comments.map((comment: CommentData) => (
                                    <div key={comment._id} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                                        <div className="flex items-start space-x-3">
                                            <MessageSquare className="w-5 h-5 text-blue-500 mt-1" />
                                            <div className="flex-1">
                                                <Link href={`/prompts/${comment.prompt._id}`} className="text-primary-600 dark:text-primary-400 hover:underline font-medium">
                                                    {comment.prompt.title}
                                                </Link>
                                                <p className="text-gray-600 dark:text-gray-400 mt-1">
                                                    {comment.text}
                                                </p>
                                                <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                                                    {new Date(comment.createdAt).toLocaleDateString('en-US', {
                                                        year: 'numeric',
                                                        month: 'long',
                                                        day: 'numeric'
                                                    })}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-12">
                                    <MessageSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                                    <p className="text-gray-600 dark:text-gray-400">No activity yet</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Contact section for AI Experts only if not own profile */}
                {isAIExpert && !isOwnProfile && (
                    <div className="mt-10 pt-8 border-t border-gray-200 dark:border-gray-600">
                        <div className="text-center">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                                Interested in working together?
                            </h3>
                            <a
                                href={`mailto:${userProfile.email}`}
                                className="inline-flex items-center space-x-2 bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 transition-colors"
                            >
                                <Mail className="w-5 h-5" />
                                <span>Contact {userProfile.name}</span>
                            </a>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
