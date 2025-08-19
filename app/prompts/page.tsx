
import { Suspense } from 'react';
import { PromptGrid } from '@/components/prompts/PromptGrid';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { FilterSortBar } from '@/components/prompts/FilterSortBar';

/**
 * Prompts listing page
 */
export default async function PromptsPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const params = await searchParams;
    const searchQuery = typeof params.search === 'string' ? params.search : '';
    const filter = typeof params.filter === 'string' ? params.filter : '';
    const sortBy = typeof params.sortBy === 'string' ? params.sortBy : 'newest';

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-8 text-center">
                Browse All <span className="gradient-text">Prompts</span>
            </h1>

            {/* Filter and Sort Bar */}
            <FilterSortBar />

            <Suspense fallback={
                <div className="flex justify-center py-12">
                    <LoadingSpinner size="lg" />
                </div>
            }>
                <PromptGrid searchQuery={searchQuery} filter={filter} sortBy={sortBy} />
            </Suspense>
        </div>
    );
}
