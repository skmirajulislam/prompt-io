import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Providers } from '@/components/providers/Providers';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'AI Prompt Marketplace - High-Quality Prompts for AI Models',
  description: 'Discover, share, and monetize high-quality prompts for ChatGPT, Gemini, DALL-E, Midjourney, and more. Join thousands of creators and businesses.',
  keywords: 'AI prompts, ChatGPT prompts, Gemini prompts, DALL-E prompts, Midjourney prompts, prompt engineering, AI marketplace',
  authors: [{ name: 'AI Prompt Marketplace Team' }],
  openGraph: {
    title: 'AI Prompt Marketplace',
    description: 'The ultimate destination for AI prompts',
    url: 'https://ai-prompt-marketplace.com',
    siteName: 'AI Prompt Marketplace',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI Prompt Marketplace',
    description: 'Discover high-quality prompts for AI models',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800`}>
        <Providers>
          <div className="flex flex-col min-h-screen">
            <Navbar />
            <main className="flex-grow">
              {children}
            </main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}