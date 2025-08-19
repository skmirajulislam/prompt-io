'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Star, Eye as EyeIcon, ShoppingCart, Lock, Crown } from 'lucide-react';
import { motion } from 'framer-motion';

interface PromptCardProps {
    id: string;
    title: string;
    author: {
        name: string;
        id: string;
    };
    rating: number;
    totalRatings: number;
    price: number;
    imageUrl: string;
    views: number;
    targetModels?: string[];
    isPremium: boolean;
}

/**
 * Responsive prompt card component with hover animations
 */
export function PromptCard({
    id,
    title,
    author,
    rating,
    totalRatings,
    price,
    imageUrl,
    views,
    targetModels,
    isPremium
}: PromptCardProps) {
    const { data: session } = useSession();
    const [imageError, setImageError] = useState(false);

    const cardVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 },
        hover: { y: -8, transition: { duration: 0.3 } }
    };

    return (
        <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            whileHover="hover"
            className="card group cursor-pointer"
        >
            <Link href={`/prompts/${id}`}>
                <div className="relative">
                    {/* Image Container */}
                    <div className="relative h-48 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800">
                        {!imageError && imageUrl ? (
                            <Image
                                src={imageUrl}
                                alt={`Example for ${title}`}
                                fill
                                className="object-cover transition-transform duration-300 group-hover:scale-105"
                                onError={() => setImageError(true)}
                            />
                        ) : (
                            <div className="flex items-center justify-center h-full">
                                <div className="text-gray-400 text-center">
                                    <EyeIcon className="w-12 h-12 mx-auto mb-2" />
                                    <p className="text-sm">Preview Image</p>
                                </div>
                            </div>
                        )}

                        {/* Premium Badge */}
                        {isPremium && (
                            <>
                                <div className="absolute top-3 right-3">
                                    <div className="bg-gradient-to-r from-amber-400 to-orange-500 text-white px-2 py-1 rounded-full text-xs font-semibold flex items-center space-x-1">
                                        <Crown className="w-3 h-3" />
                                        <span>Premium</span>
                                    </div>
                                </div>

                                {/* AI Expert Free Access Badge */}
                                <div className="absolute top-12 right-3">
                                    <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1">
                                        <Star className="w-3 h-3 fill-current" />
                                        <span>Free for AI Experts</span>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* Price Tag */}
                        {price > 0 && (
                            <div className="absolute top-3 left-3">
                                <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm text-gray-900 dark:text-white px-2 py-1 rounded-lg text-sm font-semibold">
                                    ${price.toFixed(2)}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Content */}
                    <div className="p-6">
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                            {title}
                        </h3>

                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                            by {author.name}
                        </p>

                        {/* Target Models */}
                        <div className="flex flex-wrap gap-1 mb-4">
                            {(targetModels || []).slice(0, 3).map((model) => (
                                <span
                                    key={model}
                                    className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs rounded-md"
                                >
                                    {model}
                                </span>
                            ))}
                            {(targetModels?.length || 0) > 3 && (
                                <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs rounded-md">
                                    +{(targetModels?.length || 0) - 3} more
                                </span>
                            )}
                        </div>

                        {/* Stats Row */}
                        <div className="flex justify-between items-center">
                            <div className="flex items-center space-x-4">
                                {/* Rating */}
                                <div className="flex items-center space-x-1">
                                    <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                    <span className="text-sm text-gray-700 dark:text-gray-300">
                                        {rating.toFixed(1)}
                                    </span>
                                    <span className="text-xs text-gray-500">
                                        ({totalRatings})
                                    </span>
                                </div>

                                {/* Views */}
                                <div className="flex items-center space-x-1">
                                    <EyeIcon className="w-4 h-4 text-gray-400" />
                                    <span className="text-sm text-gray-600 dark:text-gray-400">
                                        {views}
                                    </span>
                                </div>
                            </div>

                            {/* Action Button */}
                            <div className="flex items-center space-x-2">
                                {price === 0 ? (
                                    <span className="px-3 py-1 bg-secondary-100 text-secondary-800 dark:bg-secondary-900 dark:text-secondary-200 text-xs font-semibold rounded-full">
                                        Free
                                    </span>
                                ) : !session ? (
                                    <div className="flex items-center space-x-1 text-gray-500">
                                        <Lock className="w-4 h-4" />
                                        <span className="text-xs">Sign in to view</span>
                                    </div>
                                ) : (
                                    <button className="btn-primary text-xs px-3 py-1">
                                        <ShoppingCart className="w-3 h-3 mr-1" />
                                        Buy Now
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </Link>
        </motion.div>
    );
}
