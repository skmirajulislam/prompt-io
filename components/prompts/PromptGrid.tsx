'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Eye as EyeIcon } from 'lucide-react';
import { PromptCard } from './PromptCard';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

interface Prompt {
    _id: string;
    title: string;
    creator?: {
        _id: string;
        name: string;
    };
    rating?: number;
    totalRatings?: number;
    price: number;
    images?: string[];
    views?: number;
    targetModels?: string[];
}

interface PromptGridProps {
    searchQuery?: string;
    filter?: string;
    sortBy?: string;
}

/**
 * Grid component displaying prompts with filtering and sorting
 */
export function PromptGrid({ searchQuery = '', filter = '', sortBy = 'newest' }: PromptGridProps) {
    const [prompts, setPrompts] = useState<Prompt[]>([]);
    const [loading, setLoading] = useState(true);
    const [hasMore, setHasMore] = useState(true);
    const [page, setPage] = useState(1);
    const [error, setError] = useState<string | null>(null);

    const fetchPrompts = useCallback(async (pageNum: number, reset: boolean = false) => {
        try {
            setLoading(true);
            setError(null);
            const params = new URLSearchParams({
                page: pageNum.toString(),
                limit: '12',
                search: searchQuery,
                filter,
                sortBy
            });

            const response = await fetch(`/api/prompts?${params}`);

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));

                if (response.status === 503) {
                    setError('Database connection unavailable. Please set up MongoDB to see prompts.');
                } else {
                    setError(errorData.error || `HTTP error! status: ${response.status}`);
                }

                if (reset) {
                    setPrompts([]);
                }
                setHasMore(false);
                return;
            }

            const data = await response.json();

            if (reset) {
                setPrompts(data.prompts || []);
            } else {
                setPrompts(prev => [...prev, ...(data.prompts || [])]);
            }

            setHasMore(data.hasMore || false);
            setPage(pageNum);
        } catch (error) {
            console.error('Error fetching prompts:', error);
            setError('Failed to load prompts. Please check your internet connection.');
            // Set empty state when there's an error
            if (reset) {
                setPrompts([]);
            }
            setHasMore(false);
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filter, sortBy]);

    useEffect(() => {
        fetchPrompts(1, true);
    }, [fetchPrompts]);

    const loadMore = () => {
        if (!loading && hasMore) {
            fetchPrompts(page + 1);
        }
    };

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    if (loading && prompts.length === 0) {
        return (
            <div className="flex justify-center items-center py-12">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    if (prompts.length === 0) {
        return (
            <div className="text-center py-12">
                <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                    <EyeIcon className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    {error ? 'Database Connection Error' : 'No prompts found'}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto">
                    {error || 'Try adjusting your search or filter criteria'}
                </p>
                {error && (
                    <div className="mt-4 text-sm text-blue-600 dark:text-blue-400">
                        💡 Tip: Check the FIXES_SUMMARY.md file for MongoDB setup instructions
                    </div>
                )}
            </div>
        );
    }

    return (
        <div>
            <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
                {prompts.map((prompt) => (
                    <PromptCard
                        key={prompt._id}
                        id={prompt._id}
                        title={prompt.title}
                        author={{
                            name: prompt.creator?.name || 'Unknown Author',
                            id: prompt.creator?._id || ''
                        }}
                        rating={prompt.rating || 0}
                        totalRatings={prompt.totalRatings || 0}
                        price={prompt.price}
                        imageUrl={prompt.images?.[0] || ''}
                        views={prompt.views || 0}
                        targetModels={prompt.targetModels || []}
                        isPremium={prompt.price > 0}
                    />
                ))}
            </motion.div>

            {/* Load More Button */}
            {hasMore && (
                <div className="flex justify-center mt-12">
                    <button
                        onClick={loadMore}
                        disabled={loading}
                        className="btn-primary disabled:opacity-50"
                    >
                        {loading ? 'Loading...' : 'Load More Prompts'}
                    </button>
                </div>
            )}
        </div>
    );
}