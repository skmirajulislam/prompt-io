import { Suspense } from 'react';
import connectToDatabase from '@/lib/mongodb';
import User from '@/models/User';
import Prompt from '@/models/Prompt';
import { Star, FileText, User as UserIcon } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

interface Expert {
    _id: string;
    name: string;
    avatar?: string;
    expertStats: {
        averageRating: number;
        totalPublished: number;
    };
}

/**
 * Fetches all AI Experts and their aggregated stats
 * @returns Array of expert data
 */
async function getAllAIExperts(): Promise<Expert[]> {
    await connectToDatabase();
    try {
        const experts = await User.find({ role: 'AI Expert' }).select('name avatar').lean();

        const expertPromises = experts.map(async (expert) => {
            const publishedPrompts = await Prompt.find({ author: expert._id })
                .select('rating totalRatings purchases views')
                .lean();

            let totalRatingSum = 0;
            let totalRatingCount = 0;
            publishedPrompts.forEach(prompt => {
                if (prompt.rating && prompt.totalRatings) {
                    totalRatingSum += prompt.rating * prompt.totalRatings;
                    totalRatingCount += prompt.totalRatings;
                }
            });

            const averageRating = totalRatingCount > 0 ? totalRatingSum / totalRatingCount : 0;

            return {
                _id: expert._id.toString(),
                name: expert.name,
                avatar: expert.avatar,
                expertStats: {
                    averageRating: averageRating,
                    totalPublished: publishedPrompts.length,
                }
            };
        });

        const expertsWithStats = await Promise.all(expertPromises);
        return JSON.parse(JSON.stringify(expertsWithStats));
    } catch (error) {
        console.error('Error fetching all AI Experts:', error);
        return [];
    }
}

/**
 * AI Experts listing page
 */
export default async function ExpertsPage() {
    const experts = await getAllAIExperts();

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-8 text-center">
                Meet Our <span className="gradient-text">AI Experts</span>
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-400 mb-10 text-center max-w-2xl mx-auto">
                Connect with top prompt engineers and AI specialists who craft high-quality prompts.
            </p>

            <Suspense fallback={
                <div className="flex justify-center py-12">
                    <LoadingSpinner size="lg" />
                </div>
            }>
                {experts.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                            <UserIcon className="w-12 h-12 text-gray-400" />
                        </div>
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                            No AI Experts found
                        </h3>
                        <p className="text-gray-600 dark:text-gray-400">
                            Check back later or consider becoming an AI Expert yourself!
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {experts.map((expert) => (
                            <Link href={`/experts/${expert._id}`} key={expert._id}>
                                <div className="card p-6 text-center hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                    <div className="w-24 h-24 relative rounded-full overflow-hidden bg-primary-600 flex items-center justify-center text-white text-4xl font-bold mx-auto mb-4">
                                        {expert.avatar ? (
                                            <Image src={expert.avatar} alt={expert.name} fill className="object-cover" />
                                        ) : (
                                            expert.name?.charAt(0).toUpperCase()
                                        )}
                                    </div>
                                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                                        {expert.name}
                                    </h3>
                                    <p className="text-gray-600 dark:text-gray-400 mb-4">AI Expert</p>
                                    <div className="flex items-center justify-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                                        <div className="flex items-center space-x-1">
                                            <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                            <span>{expert.expertStats.averageRating.toFixed(1)}</span>
                                        </div>
                                        <div className="flex items-center space-x-1">
                                            <FileText className="w-4 h-4" />
                                            <span>{expert.expertStats.totalPublished} Prompts</span>
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </Suspense>
        </div>
    );
}