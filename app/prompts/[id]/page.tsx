import React from 'react';
import { notFound } from 'next/navigation';
import connectToDatabase from '@/lib/mongodb';
import Prompt from '@/models/Prompt';
import User from '@/models/User';
import Comment from '@/models/Comment';
import Purchase from '@/models/Purchase';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { Eye, Star, Crown, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { CommentSection } from '@/components/prompts/CommentSection';
import { PaymentSection } from '@/components/prompts/PaymentSection';
import { RatingComponent } from '@/components/prompts/RatingComponent';
import { DynamicStats } from '@/components/prompts/DynamicStats';
import { PromptVersionsClient } from '@/components/prompts/PromptVersionsClient';
import { EditablePrompt } from '@/components/prompts/EditablePrompt';

interface PromptDetailPageProps {
    params: Promise<{ id: string }>;
}

/**
 * Fetches a single prompt by ID from the database
 * @param id - The ID of the prompt to fetch
 * @returns The prompt data or null if not found
 */
async function getPrompt(id: string) {
    await connectToDatabase();
    try {
        const prompt = await Prompt.findById(id)
            .populate({
                path: 'creator',
                model: User,
                select: 'name role avatar'
            })
            .lean(); // Use .lean() for plain JavaScript objects

        if (prompt) {
            // Fetch comments for this prompt
            const comments = await Comment.find({ prompt: id })
                .populate({
                    path: 'author',
                    model: User,
                    select: '_id name avatar role'
                })
                .sort({ createdAt: -1 })
                .lean();

            // Increment view count
            await Prompt.findByIdAndUpdate(id, { $inc: { views: 1 } });

            // Ensure all fields have default values for backward compatibility
            const transformedPrompt = {
                ...prompt,
                rating: (prompt as { rating?: number }).rating || 0,
                totalRatings: (prompt as { totalRatings?: number }).totalRatings || 0,
                views: (prompt as { views?: number }).views || 0,
                targetModels: (prompt as { targetModels?: string[] }).targetModels || [],
                tags: (prompt as { tags?: string[] }).tags || [],
                images: (prompt as { images?: string[] }).images || [],
                comments: comments || [],
                promptVersions: (prompt as { promptVersions?: Array<{ type: string; content: string; price: number; isRequired: boolean; isPublicAccess: boolean }> }).promptVersions || [
                    {
                        type: 'general',
                        content: (prompt as { content: string }).content,
                        price: (prompt as { price: number }).price,
                        isRequired: true,
                        isPublicAccess: false
                    }
                ]
            };

            return JSON.parse(JSON.stringify(transformedPrompt));
        }

        return null;
    } catch (error) {
        console.error('Error fetching prompt:', error);
        return null;
    }
}

/**
 * Detailed prompt view page
 */
export default async function PromptDetailPage({ params }: PromptDetailPageProps) {
    const { id } = await params;
    const prompt = await getPrompt(id);
    const session = await getServerSession(authOptions) as { user?: { id: string; role?: string } } | null;

    if (!prompt) {
        notFound();
    }

    // Check if user is the creator of the prompt
    const isCreator = session?.user?.id === prompt.creator._id;

    // Fetch current user's full profile and purchases if logged in
    let currentUser: { role?: string; rating?: number; totalRatings?: number; isVerified?: boolean } | null = null;
    let userPurchasedVersions: string[] = [];

    if (session?.user?.id) {
        await connectToDatabase();
        currentUser = await User.findById(session.user.id)
            .select('role rating totalRatings isVerified')
            .lean() as { role?: string; rating?: number; totalRatings?: number; isVerified?: boolean } | null;

        // Check user's purchased versions for this prompt
        const userPurchase = await Purchase.findOne({
            user: session.user.id,
            prompt: prompt._id,
            status: 'completed'
        }).lean();

        userPurchasedVersions = (userPurchase as { promptVersions?: string[] })?.promptVersions || [];
    }

    const isPremium = prompt.price > 0;
    const isPurchased = Boolean(session?.user?.role === 'AI Expert' || (session?.user as { purchases?: string[] })?.purchases?.includes(prompt._id));
    // For subscription, we'd need to check the user's active subscriptions and promptsUsed
    const hasActiveSubscription = Boolean(session?.user?.role === 'AI Expert' ||
        ((session?.user as { subscriptions?: { status: string; promptsUsed: number }[] })?.subscriptions?.some(
            sub => sub.status === 'active' && sub.promptsUsed < 140
        ))); // Simplified check

    // Check if user is a verified AI expert
    const isVerifiedAIExpert = currentUser?.role === 'ai_expert' &&
        currentUser?.isVerified &&
        (currentUser?.rating || 0) >= 4.0;

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 lg:p-10">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
                    {/* Left Column: Images & Details */}
                    <div className="lg:col-span-2">
                        <EditablePrompt
                            promptId={prompt._id}
                            initialTitle={prompt.title}
                            initialDescription={prompt.description}
                            initialContent={prompt.content}
                            initialPrice={prompt.price}
                            isCreator={isCreator}
                        />
                        <p className="text-lg text-gray-600 dark:text-gray-400 mb-6">
                            by{' '}
                            <Link href={`/experts/${prompt.creator._id}`} className="text-primary-600 hover:underline">
                                {prompt.creator.name}
                            </Link>
                        </p>

                        {/* Tags Section */}
                        {prompt.tags && prompt.tags.length > 0 && (
                            <div className="mb-6">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                                    Compatible with
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                    {prompt.tags.map((tag: string, index: number) => (
                                        <span
                                            key={index}
                                            className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200"
                                        >
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Main Image */}
                        <div className="relative w-full h-96 rounded-xl overflow-hidden mb-6 bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                            {prompt.images && prompt.images.length > 0 ? (
                                <Image
                                    src={prompt.images[0]}
                                    alt={`Output example for ${prompt.title}`}
                                    fill
                                    className="object-cover"
                                />
                            ) : (
                                <div className="text-gray-400 text-center">
                                    <Eye className="w-16 h-16 mx-auto mb-2" />
                                    <p className="text-lg">No preview image available</p>
                                </div>
                            )}
                        </div>

                        {/* Thumbnail Images */}
                        {prompt.images && prompt.images.length > 1 && (
                            <div className="flex space-x-4 overflow-x-auto mb-8">
                                {prompt.images.slice(1, 3).map((img: string, index: number) => (
                                    <div key={index} className="relative w-32 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700">
                                        <Image
                                            src={img}
                                            alt={`Output example ${index + 2}`}
                                            fill
                                            className="object-cover"
                                        />
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Prompt Versions with Slider - Show editing for creators, purchasing for users */}
                        <PromptVersionsClient
                            promptId={prompt._id}
                            promptVersions={prompt.promptVersions}
                            initialUserPurchasedVersions={isCreator ? prompt.promptVersions.map((v: { type: string }) => v.type) : userPurchasedVersions}
                            isCreator={isCreator}
                        />
                    </div>

                    {/* Right Column: Stats & Actions */}
                    <div className="lg:col-span-1">
                        <div className="bg-gray-50 dark:bg-gray-900 rounded-xl p-6 shadow-inner mb-8">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center space-x-2">
                                    <Star className="w-6 h-6 text-yellow-400 fill-current" />
                                    <span className="text-2xl font-bold text-gray-900 dark:text-white">
                                        {(prompt.rating || 0).toFixed(1)}
                                    </span>
                                    <span className="text-gray-600 dark:text-gray-400">
                                        ({prompt.totalRatings || 0} ratings)
                                    </span>
                                </div>
                                {isPremium && (
                                    <div className="bg-gradient-to-r from-amber-400 to-orange-500 text-white px-3 py-1 rounded-full text-sm font-semibold flex items-center space-x-1">
                                        <Crown className="w-4 h-4" />
                                        <span>Premium</span>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center space-x-4 text-gray-600 dark:text-gray-400 mb-6">
                                <DynamicStats
                                    initialViews={prompt.views || 0}
                                    initialCommentCount={(prompt.comments || []).length}
                                    promptId={prompt._id}
                                />
                            </div>

                            {/* Category Section */}
                            <div className="mb-6">
                                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Category:</h4>
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 capitalize">
                                    {prompt.category}
                                </span>
                            </div>

                            <div className="mb-6">
                                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Target AI Models:</h4>
                                <div className="flex flex-wrap gap-2">
                                    {(prompt.tags && prompt.tags.length > 0) ? (
                                        prompt.tags.map((model: string) => (
                                            <span
                                                key={model}
                                                className="px-3 py-1 bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200 text-sm rounded-full capitalize"
                                            >
                                                {model}
                                            </span>
                                        ))
                                    ) : (
                                        <span className="text-gray-500 dark:text-gray-400 text-sm">
                                            Compatible with most AI models
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Payment Section - Only show for non-creators */}
                            {!isCreator && (
                                <PaymentSection
                                    promptId={prompt._id}
                                    price={prompt.price}
                                    promptVersions={prompt.promptVersions}
                                    userPurchasedVersions={userPurchasedVersions}
                                    isPurchased={isPurchased}
                                    hasActiveSubscription={hasActiveSubscription}
                                    isVerifiedAIExpert={isVerifiedAIExpert}
                                    authorId={prompt.creator._id}
                                    currentUserId={session?.user?.id}
                                />
                            )}                            {/* Rating Section */}
                            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                                    Rate this Prompt
                                </h3>
                                <RatingComponent
                                    promptId={prompt._id}
                                    currentRating={prompt.rating || 0}
                                    totalRatings={prompt.totalRatings || 0}
                                    isOwner={session?.user?.id === prompt.creator._id}
                                    showStats={true}
                                />
                            </div>
                        </div>

                        {/* Author Profile Link */}
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg text-center">
                            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                                About the Author
                            </h3>
                            <div className="w-24 h-24 bg-primary-600 rounded-full flex items-center justify-center mx-auto mb-4 text-white text-4xl font-bold">
                                {prompt.creator?.name?.charAt(0).toUpperCase() || 'U'}
                            </div>
                            <h4 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                                {prompt.creator?.name || 'Unknown Author'}
                            </h4>
                            <p className="text-gray-600 dark:text-gray-400 mb-4">
                                {prompt.creator?.role === 'AI Expert' ? 'AI Expert / Prompt Engineer' : 'User'}
                            </p>
                            <Link href={`/experts/${prompt.creator?._id}`} className="btn-secondary inline-flex items-center">
                                View Profile <ArrowRight className="w-4 h-4 ml-2" />
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Comment Section */}
                <div className="mt-12 border-t border-gray-200 dark:border-gray-700 pt-12">
                    <CommentSection promptId={prompt._id} initialComments={prompt.comments || []} />
                </div>
            </div>
        </div>
    );
}