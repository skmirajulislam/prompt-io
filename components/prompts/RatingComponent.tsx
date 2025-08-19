'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';

interface RatingComponentProps {
    promptId: string;
    currentRating: number;
    totalRatings: number;
    isOwner?: boolean;
    showStats?: boolean;
}

/**
 * Interactive rating component with 5-star system
 */
export function RatingComponent({
    promptId,
    currentRating,
    totalRatings,
    isOwner = false,
    showStats = true
}: RatingComponentProps) {
    const { data: session } = useSession();
    const [userRating, setUserRating] = useState<number | null>(null);
    const [hoveredRating, setHoveredRating] = useState<number | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [hasRated, setHasRated] = useState(false);

    // Fetch user's current rating when component mounts
    useEffect(() => {
        const fetchUserRating = async () => {
            const sessionUser = session?.user as { id?: string } | undefined;
            if (!sessionUser?.id) return;

            try {
                const response = await fetch(`/api/prompts/${promptId}/rating`);
                if (response.ok) {
                    const data = await response.json();
                    setUserRating(data.rating);
                    setHasRated(data.hasRated);
                }
            } catch (error) {
                console.error('Error fetching user rating:', error);
            }
        };

        fetchUserRating();
    }, [promptId, session]);

    const handleRatingSubmit = async (rating: number) => {
        const sessionUser = session?.user as { id?: string } | undefined;
        if (!sessionUser?.id) {
            toast.error('Please sign in to rate this prompt');
            return;
        }

        if (isOwner) {
            toast.error('You cannot rate your own prompt');
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await fetch(`/api/prompts/${promptId}/rating`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rating })
            });

            if (response.ok) {
                const data = await response.json();
                setUserRating(rating);
                setHasRated(true);
                toast.success(data.message);

                // Refresh comments if the function is available
                if (typeof window !== 'undefined' && (window as { refreshComments?: () => Promise<void> }).refreshComments) {
                    await (window as { refreshComments?: () => Promise<void> }).refreshComments?.();
                }

                // Trigger a page refresh to update the overall rating
                setTimeout(() => window.location.reload(), 1000);
            } else {
                const errorData = await response.json();
                toast.error(errorData.message || 'Failed to submit rating');
            }
        } catch (error) {
            console.error('Rating submission error:', error);
            toast.error('Failed to submit rating');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRatingDelete = async () => {
        if (!hasRated) return;

        setIsSubmitting(true);
        try {
            const response = await fetch(`/api/prompts/${promptId}/rating`, {
                method: 'DELETE'
            });

            if (response.ok) {
                setUserRating(null);
                setHasRated(false);
                toast.success('Rating removed successfully');

                // Trigger a page refresh to update the overall rating
                setTimeout(() => window.location.reload(), 1000);
            } else {
                const errorData = await response.json();
                toast.error(errorData.message || 'Failed to remove rating');
            }
        } catch (error) {
            console.error('Rating deletion error:', error);
            toast.error('Failed to remove rating');
        } finally {
            setIsSubmitting(false);
        }
    };

    const displayRating = hoveredRating ?? userRating ?? 0;

    if (isOwner) {
        return (
            <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                            key={star}
                            className={`w-5 h-5 ${star <= currentRating
                                ? 'text-yellow-500 fill-current'
                                : 'text-gray-300'
                                }`}
                        />
                    ))}
                </div>
                {showStats && (
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                        {currentRating.toFixed(1)} ({totalRatings} {totalRatings === 1 ? 'rating' : 'ratings'})
                    </span>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {/* Overall Rating Display */}
            {showStats && (
                <div className="flex items-center space-x-2">
                    <div className="flex items-center space-x-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                                key={star}
                                className={`w-5 h-5 ${star <= currentRating
                                    ? 'text-yellow-500 fill-current'
                                    : 'text-gray-300'
                                    }`}
                            />
                        ))}
                    </div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                        {currentRating.toFixed(1)} ({totalRatings} {totalRatings === 1 ? 'rating' : 'ratings'})
                    </span>
                </div>
            )}

            {/* User Rating Interface */}
            {(session?.user as { id?: string } | undefined)?.id && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                {hasRated ? 'Your rating:' : 'Rate this prompt:'}
                            </p>
                            <div className="flex items-center space-x-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <motion.button
                                        key={star}
                                        whileHover={{ scale: 1.1 }}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={() => handleRatingSubmit(star)}
                                        onMouseEnter={() => setHoveredRating(star)}
                                        onMouseLeave={() => setHoveredRating(null)}
                                        disabled={isSubmitting}
                                        className={`p-1 rounded transition-colors ${isSubmitting
                                            ? 'cursor-not-allowed opacity-50'
                                            : 'cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600'
                                            }`}
                                    >
                                        <Star
                                            className={`w-6 h-6 transition-colors ${star <= displayRating
                                                ? 'text-yellow-500 fill-current'
                                                : 'text-gray-300 hover:text-yellow-400'
                                                }`}
                                        />
                                    </motion.button>
                                ))}
                            </div>
                        </div>

                        {/* Remove Rating Button */}
                        {hasRated && (
                            <button
                                onClick={handleRatingDelete}
                                disabled={isSubmitting}
                                className="text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50"
                            >
                                Remove Rating
                            </button>
                        )}
                    </div>

                    {/* Rating Labels */}
                    {hoveredRating && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                            {getRatingLabel(hoveredRating)}
                        </p>
                    )}
                </div>
            )}

            {/* Sign in prompt for unauthenticated users */}
            {!(session?.user as { id?: string } | undefined)?.id && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 text-center">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        Sign in to rate this prompt
                    </p>
                </div>
            )}
        </div>
    );
}

/**
 * Get descriptive label for rating value
 */
function getRatingLabel(rating: number): string {
    switch (rating) {
        case 1: return '⭐ Poor - Doesn\'t work well';
        case 2: return '⭐⭐ Fair - Some issues';
        case 3: return '⭐⭐⭐ Good - Works as expected';
        case 4: return '⭐⭐⭐⭐ Very Good - Excellent results';
        case 5: return '⭐⭐⭐⭐⭐ Outstanding - Perfect prompt!';
        default: return '';
    }
}
