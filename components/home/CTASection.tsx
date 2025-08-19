'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, ArrowRight, Check } from 'lucide-react';
import { AuthModal } from '@/components/auth/AuthModal';

/**
 * Call-to-action section for subscription conversion
 */
export function CTASection() {
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

    const features = [
        'Access to 140 premium prompts monthly',
        'AI-powered search functionality',
        'Direct expert consultation',
        'Priority customer support',
        'Early access to new features'
    ];

    return (
        <>
            <section className="py-20 bg-gradient-to-r from-primary-600 via-purple-600 to-primary-700 relative overflow-hidden">
                {/* Background Pattern */}
                <div className="absolute inset-0 bg-grid-pattern opacity-10" />

                <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true }}
                    >
                        <div className="inline-flex items-center space-x-2 bg-white/20 backdrop-blur-sm text-white px-4 py-2 rounded-full text-sm font-medium mb-8">
                            <Crown className="w-4 h-4" />
                            <span>Premium Membership</span>
                        </div>

                        <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">
                            Ready to Level Up Your AI Game?
                        </h2>

                        <p className="text-xl text-white/90 mb-8">
                            Join our premium community and get unlimited access to expert-crafted prompts
                        </p>

                        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 mb-10 border border-white/20">
                            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left text-white/90 text-lg">
                                {features.map((feature, index) => (
                                    <motion.li
                                        key={index}
                                        initial={{ opacity: 0, x: -20 }}
                                        whileInView={{ opacity: 1, x: 0 }}
                                        transition={{ duration: 0.5, delay: index * 0.1 }}
                                        viewport={{ once: true }}
                                        className="flex items-center space-x-3"
                                    >
                                        <Check className="w-5 h-5 text-white flex-shrink-0" />
                                        <span>{feature}</span>
                                    </motion.li>
                                ))}
                            </ul>
                            <div className="mt-8 text-center">
                                <span className="text-4xl font-bold text-white">$14</span>
                                <span className="text-white/80">/month</span>
                            </div>
                        </div>

                        <button
                            onClick={() => setIsAuthModalOpen(true)}
                            className="bg-white text-primary-600 hover:bg-gray-100 transition-colors duration-200 font-bold py-3 px-8 rounded-full text-lg inline-flex items-center group"
                        >
                            Get Premium Access
                            <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                        </button>
                    </motion.div>
                </div>
            </section>

            <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
        </>
    );
}