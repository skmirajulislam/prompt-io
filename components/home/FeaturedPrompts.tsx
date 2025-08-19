import { PromptGrid } from '@/components/prompts/PromptGrid';

/**
 * Featured prompts section for homepage
 */
export async function FeaturedPrompts() {
    return (
        <section className="py-16 bg-white dark:bg-gray-900">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-12">
                    <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
                        Featured <span className="gradient-text">Prompts</span>
                    </h2>
                    <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
                        Discover our most popular and highest-rated prompts, handpicked by our community
                    </p>
                </div>

                <PromptGrid />
            </div>
        </section>
    );
}
