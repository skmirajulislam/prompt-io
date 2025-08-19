'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Search, Sparkles, TrendingUp, Users } from 'lucide-react';
import { AuthModal } from '@/components/auth/AuthModal';

/**
 * Hero section with animated elements and call-to-action
 */
export function HeroSection() {
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.2
            }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 30 },
        visible: { opacity: 1, y: 0 }
    };

    return (
        <>
            <section className="relative overflow-hidden bg-gradient-to-br from-primary-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-purple-900">
                {/* Background Pattern */}
                <div className="absolute inset-0 bg-grid-pattern opacity-5" />

                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
                    <motion.div
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                        className="text-center"
                    >
                        <motion.div variants={itemVariants} className="mb-8">
                            <div className="inline-flex items-center space-x-2 bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200 px-4 py-2 rounded-full text-sm font-medium mb-6">
                                <Sparkles className="w-4 h-4" />
                                <span>Unlock AI's Full Potential</span>
                            </div>

                            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 dark:text-white mb-6 leading-tight">
                                The Ultimate{' '}
                                <span className="gradient-text">AI Prompt</span>
                                <br />
                                Marketplace
                            </h1>
                        </motion.div>

                        <motion.p
                            variants={itemVariants}
                            className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-3xl mx-auto leading-relaxed"
                        >
                            Discover thousands of expertly crafted prompts for ChatGPT, Gemini, DALL-E, and more.
                            Save time, boost creativity, and achieve better results with prompts that actually work.
                        </motion.p>

                        <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
                            <Link href="/prompts" className="btn-primary text-lg px-8 py-3 rounded-xl">
                                Browse Prompts
                            </Link>
                            <button
                                onClick={() => setIsAuthModalOpen(true)}
                                className="btn-secondary text-lg px-8 py-3 rounded-xl"
                            >
                                Get Started Free
                            </button>
                        </motion.div>

                        {/* Feature Icons */}
                        <motion.div
                            variants={itemVariants}
                            className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto"
                        >
                            <div className="text-center">
                                <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                    <Search className="w-8 h-8 text-primary-600 dark:text-primary-400" />
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                                    Smart Search
                                </h3>
                                <p className="text-gray-600 dark:text-gray-400">
                                    AI-powered search to find the perfect prompt for your needs
                                </p>
                            </div>

                            <div className="text-center">
                                <div className="w-16 h-16 bg-secondary-100 dark:bg-secondary-900 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                    <TrendingUp className="w-8 h-8 text-secondary-600 dark:text-secondary-400" />
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                                    Proven Results
                                </h3>
                                <p className="text-gray-600 dark:text-gray-400">
                                    All prompts are tested and rated by our community
                                </p>
                            </div>

                            <div className="text-center">
                                <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                    <Users className="w-8 h-8 text-purple-600 dark:text-purple-400" />
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                                    Expert Community
                                </h3>
                                <p className="text-gray-600 dark:text-gray-400">
                                    Connect with top prompt engineers and AI experts
                                </p>
                            </div>
                        </motion.div>
                    </motion.div>
                </div>

                {/* Floating Elements */}
                <div className="absolute top-20 left-10 w-20 h-20 bg-primary-400/20 rounded-full blur-xl animate-bounce-gentle" />
                <div className="absolute bottom-20 right-10 w-32 h-32 bg-purple-400/20 rounded-full blur-xl animate-bounce-gentle" style={{ animationDelay: '1s' }} />
            </section>

            <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
        </>
    );
}