'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, Filter, SortAsc } from 'lucide-react';

/**
 * Filter and sort controls for the prompts page
 */
export function FilterSortBar() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
    const currentFilter = searchParams.get('filter') || 'all';
    const currentSort = searchParams.get('sortBy') || 'newest';

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        updateURL({ search: searchQuery });
    };

    const handleFilterChange = (filter: string) => {
        updateURL({ filter: filter === 'all' ? '' : filter });
    };

    const handleSortChange = (sortBy: string) => {
        updateURL({ sortBy });
    };

    const updateURL = (updates: Record<string, string>) => {
        const params = new URLSearchParams(searchParams.toString());

        Object.entries(updates).forEach(([key, value]) => {
            if (value) {
                params.set(key, value);
            } else {
                params.delete(key);
            }
        });

        router.push(`/prompts?${params.toString()}`);
    };

    const categories = [
        { value: 'all', label: 'All Categories' },
        { value: 'writing', label: 'Writing' },
        { value: 'coding', label: 'Coding' },
        { value: 'marketing', label: 'Marketing' },
        { value: 'creative', label: 'Creative' },
        { value: 'business', label: 'Business' },
        { value: 'education', label: 'Education' },
        { value: 'research', label: 'Research' },
        { value: 'other', label: 'Other' }
    ];

    const sortOptions = [
        { value: 'newest', label: 'Newest First' },
        { value: 'oldest', label: 'Oldest First' },
        { value: 'top-rated', label: '⭐ Top Rated' },
        { value: 'most-rated', label: '📊 Most Rated' },
        { value: 'popular', label: '❤️ Most Liked' },
        { value: 'price-low', label: '💰 Price: Low to High' },
        { value: 'price-high', label: '💰 Price: High to Low' }
    ];

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-8">
            <div className="flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
                {/* Search Bar */}
                <form onSubmit={handleSearch} className="flex-1 lg:max-w-md">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search prompts..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10 input-field w-full"
                        />
                    </div>
                </form>

                <div className="flex flex-col sm:flex-row gap-4">
                    {/* Category Filter */}
                    <div className="relative">
                        <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                        <select
                            value={currentFilter}
                            onChange={(e) => handleFilterChange(e.target.value)}
                            className="pl-10 input-field appearance-none bg-white dark:bg-gray-700 cursor-pointer min-w-[180px]"
                        >
                            {categories.map((category) => (
                                <option key={category.value} value={category.value}>
                                    {category.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Sort Options */}
                    <div className="relative">
                        <SortAsc className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                        <select
                            value={currentSort}
                            onChange={(e) => handleSortChange(e.target.value)}
                            className="pl-10 input-field appearance-none bg-white dark:bg-gray-700 cursor-pointer min-w-[200px]"
                        >
                            {sortOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Active Filters Display */}
            {(searchQuery || currentFilter !== 'all' || currentSort !== 'newest') && (
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <div className="flex flex-wrap gap-2 items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Active filters:</span>

                        {searchQuery && (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200">
                                Search: &ldquo;{searchQuery}&rdquo;
                            </span>
                        )}

                        {currentFilter !== 'all' && (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-secondary-100 dark:bg-secondary-900 text-secondary-800 dark:text-secondary-200">
                                Category: {categories.find(c => c.value === currentFilter)?.label}
                            </span>
                        )}

                        {currentSort !== 'newest' && (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-accent-100 dark:bg-accent-900 text-accent-800 dark:text-accent-200">
                                Sort: {sortOptions.find(s => s.value === currentSort)?.label}
                            </span>
                        )}

                        <button
                            onClick={() => router.push('/prompts')}
                            className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 underline"
                        >
                            Clear all
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
