import { Suspense } from 'react';
import { HeroSection } from '@/components/home/HeroSection';
import { FeaturedPrompts } from '@/components/home/FeaturedPrompts';
import { StatsSection } from '@/components/home/StatsSection';
import { TestimonialsSection } from '@/components/home/TestimonialsSection';
import { CTASection } from '@/components/home/CTASection';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

/**
 * Homepage component with multiple sections
 */
export default function HomePage() {
  return (
    <div className="min-h-screen">
      <HeroSection />

      <Suspense fallback={
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      }>
        <FeaturedPrompts />
      </Suspense>

      <StatsSection />
      <TestimonialsSection />
      <CTASection />
    </div>
  );
}