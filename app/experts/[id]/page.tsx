import { notFound } from 'next/navigation';
import connectToDatabase from '@/lib/mongodb';
import User from '@/models/User';
import Prompt from '@/models/Prompt';
import { Star, FileText, MessageSquare, Mail, Lock } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AuthModal } from '@/components/auth/AuthModal'; // Client component, but used for conditional rendering


interface ExpertDetailPageProps {
    params: Promise<{ id: string }>;
}

/**
 * Fetches AI Expert data and their published prompts
 * @param id - The ID of the AI Expert to fetch
 * @returns The expert data and their prompts, or null if not found
 */
async function getAIExpert(id: string) {
    await connectToDatabase();
    try {
        const expert = await User.findById(id).lean();

        if (!expert || expert.role !== 'AI Expert') {
            return null;
        }

        const publishedPrompts = await Prompt.find({ author: expert._id })
            .select('title rating totalRatings price images views targetModels')
            .lean();

        // Calculate average rating and total sales/views for the expert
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

        return JSON.parse(JSON.stringify({
            ...expert,
            publishedPrompts,
            expertStats: {
                averageRating: averageRating,
                totalPublished: publishedPrompts.length,
                totalSales: totalSales,
                totalViews: totalViews,
            }
        }));
    } catch (error) {
        console.error('Error fetching AI Expert:', error);
        return null;
    }
}

/**
 * AI Expert profile page
 */
export default async function ExpertDetailPage({ params }: ExpertDetailPageProps) {
    const { id } = await params;
    const expert = await getAIExpert(id);
    const session = await getServerSession(authOptions);

    if (!expert) {
        notFound();
    }

    const isPremiumSubscriber = session?.user?.role === 'AI Expert' || (session?.user?.subscriptions && session.user.subscriptions.some((sub: any) => sub.status === 'active')); // Simplified check

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 lg:p-10">
                <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8 mb-10">
                    <div className="w-32 h-32 relative rounded-full overflow-hidden bg-primary-600 flex items-center justify-center text-white text-5xl font-bold flex-shrink-0">
                        {expert.avatar ? (
                            <Image src={expert.avatar} alt={expert.name} fill className="object-cover" />
                        ) : (
                            expert.name?.charAt(0).toUpperCase()
                        )}
                    </div>
                    <div className="text-center md:text-left">
                        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-2">
                            {expert.name}
                        </h1>
                        <p className="text-xl text-primary-600 dark:text-primary-400 mb-4">
                            AI Expert / Prompt Engineer
                        </p>
                        <div className="flex items-center justify-center md:justify-start space-x-6 text-gray-600 dark:text-gray-400">
                            <div className="flex items-center space-x-1">
                                <Star className="w-5 h-5 text-yellow-400 fill-current" />
                                <span>{expert.expertStats.averageRating.toFixed(1)} Avg. Rating</span>
                            </div>
                            <div className="flex items-center space-x-1">
                                <FileText className="w-5 h-5" />
                                <span>{expert.expertStats.totalPublished} Prompts Published</span>
                            </div>
                        </div>

                        {/* Contact Button (visible to premium subscribers) */}
                        {isPremiumSubscriber ? (
                            <a href={`mailto:${expert.email}`} className="btn-primary mt-6 inline-flex items-center">
                                <Mail className="w-5 h-5 mr-2" /> Request 1-on-1 Support
                            </a>
                        ) : (
                            <div className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg text-center text-gray-500 dark:text-gray-400 mt-6">
                                <Lock className="w-6 h-6 mx-auto mb-2" />
                                <p className="text-sm">Subscribe to Premium to contact this expert.</p>
                                <Link href="/subscription" className="text-primary-600 hover:underline text-sm mt-1 block">
                                    Learn more about Premium
                                </Link>
                            </div>
                        )}
                    </div>
                </div>

                <div className="border-t border-gray-200 dark:border-gray-700 pt-10 mt-10">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                        Prompts by {expert.name}
                    </h2>
                    {expert.publishedPrompts && expert.publishedPrompts.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {expert.publishedPrompts.map((prompt: any) => (
                                <Link href={`/prompts/${prompt._id}`} key={prompt._id}>
                                    <div className="card p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                        <div className="relative w-full h-40 rounded-lg overflow-hidden mb-3 bg-gray-100 dark:bg-gray-700">
                                            {prompt.images && prompt.images.length > 0 && (
                                                <Image src={prompt.images[0]} alt={prompt.title} fill className="object-cover" />
                                            )}
                                        </div>
                                        <h3 className="font-semibold text-gray-900 dark:text-white line-clamp-2 mb-2">
                                            {prompt.title}
                                        </h3>
                                        <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                                            <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                            <span>{prompt.rating?.toFixed(1) || 'N/A'} ({prompt.totalRatings || 0})</span>
                                            {prompt.price > 0 && (
                                                <span className="ml-auto px-2 py-1 bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200 rounded-full text-xs font-semibold">
                                                    ${prompt.price.toFixed(2)}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <p className="text-gray-600 dark:text-gray-400 text-center py-8">
                            This expert has not published any prompts yet.
                        </p>
                    )}
                </div>
            </div>
            {/* AuthModal is a client component, so it needs to be rendered conditionally on the client side if needed */}
            {/* <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} /> */}
        </div>
    );
}