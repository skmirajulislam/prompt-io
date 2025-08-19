'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Check, Crown, ArrowRight, Loader2, X } from 'lucide-react';
import { AuthModal } from '@/components/auth/AuthModal';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';

/**
 * Subscription page displaying premium plan details
 */
export default function SubscriptionPage() {
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isCanceling, setIsCanceling] = useState(false);
    const { data: session, update } = useSession();
    const router = useRouter();
    const searchParams = useSearchParams();

    // Handle success/cancel redirects from Stripe
    useEffect(() => {
        const success = searchParams.get('success');
        const canceled = searchParams.get('canceled');
        const sessionId = searchParams.get('session_id');

        if (success === 'true') {
            toast.success('Welcome to Premium! Your subscription is now active.');
            // Update session to reflect premium status
            update();
        }

        if (canceled === 'true') {
            toast.error('Subscription canceled. You can try again anytime.');
        }

        // Clean up URL
        if (success || canceled || sessionId) {
            router.replace('/subscription');
        }
    }, [searchParams, router, update]);

    const premiumBenefits = [
        'Access to 140 premium prompts per month',
        'Advanced AI-powered search',
        'Ability to view all AI Expert profiles',
        'Direct 1-on-1 support requests from AI Experts',
        'Early access to new features and beta programs',
        'Ad-free experience across the platform',
        'Exclusive community forum access'
    ];

    const handleSubscribeClick = async () => {
        if (!session) {
            setIsAuthModalOpen(true);
            return;
        }

        // Check if user is already premium
        const userSession = session as { user: { isPremium?: boolean;[key: string]: unknown } };
        if (userSession?.user?.isPremium) {
            toast('You are already a Premium subscriber!', { icon: '👑' });
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch('/api/stripe/create-checkout-session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    priceId: process.env.NEXT_PUBLIC_STRIPE_PREMIUM_PRICE_ID || 'price_premium_monthly',
                    mode: 'subscription'
                }),
            });

            if (response.ok) {
                const { url } = await response.json();
                if (url) {
                    window.location.href = url;
                } else {
                    toast.error('Failed to create checkout session');
                }
            } else {
                const errorData = await response.json();
                toast.error(errorData.message || 'Failed to start checkout process');
            }
        } catch (error) {
            console.error('Subscription error:', error);
            toast.error('An error occurred. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleCancelSubscription = async () => {
        if (!confirm('Are you sure you want to cancel your subscription? You will continue to have access until the end of your current billing period.')) {
            return;
        }

        setIsCanceling(true);
        try {
            const response = await fetch('/api/stripe/cancel-subscription', {
                method: 'POST',
            });

            if (response.ok) {
                const data = await response.json();
                toast.success(data.message);
                // Update session to reflect new subscription status
                update();
            } else {
                const errorData = await response.json();
                toast.error(errorData.message || 'Failed to cancel subscription');
            }
        } catch (error) {
            console.error('Cancellation error:', error);
            toast.error('An error occurred. Please try again.');
        } finally {
            setIsCanceling(false);
        }
    };

    const userSession = session as { user: { isPremium?: boolean;[key: string]: unknown } } | null;
    const isPremium = userSession?.user?.isPremium || false;

    return (
        <>
            <section className="py-16 bg-gradient-to-br from-primary-50 to-purple-50 dark:from-gray-900 dark:to-purple-900">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                    >
                        <div className="inline-flex items-center space-x-2 bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 px-4 py-2 rounded-full text-sm font-medium mb-6">
                            <Crown className="w-4 h-4" />
                            <span>Go Premium</span>
                        </div>

                        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-6">
                            Unlock the Full Power of <span className="gradient-text">AI Prompts</span>
                        </h1>

                        <p className="text-xl text-gray-600 dark:text-gray-300 mb-10">
                            Elevate your AI creations with exclusive access to our curated premium prompt library and advanced features.
                        </p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 lg:p-10 border border-primary-200 dark:border-primary-700"
                    >
                        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                            Premium Plan
                        </h2>
                        <p className="text-gray-600 dark:text-gray-400 mb-6">
                            The best value for serious AI enthusiasts and professionals.
                        </p>

                        <div className="text-5xl font-bold text-primary-600 dark:text-primary-400 mb-8">
                            $14<span className="text-xl text-gray-500 dark:text-gray-400">/month</span>
                        </div>

                        <ul className="text-left space-y-4 mb-10">
                            {premiumBenefits.map((benefit, index) => (
                                <motion.li
                                    key={index}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.4, delay: 0.3 + index * 0.05 }}
                                    className="flex items-center space-x-3 text-gray-700 dark:text-gray-300"
                                >
                                    <Check className="w-5 h-5 text-green-500 flex-shrink-0" />
                                    <span>{benefit}</span>
                                </motion.li>
                            ))}
                        </ul>

                        {isPremium ? (
                            <div className="space-y-4">
                                <div className="inline-flex items-center space-x-2 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-4 py-2 rounded-full text-sm font-medium">
                                    <Crown className="w-4 h-4" />
                                    <span>Premium Active</span>
                                </div>
                                <p className="text-gray-600 dark:text-gray-400">
                                    You&apos;re currently enjoying all Premium benefits!
                                </p>
                                <button
                                    onClick={handleCancelSubscription}
                                    disabled={isCanceling}
                                    className="w-full text-lg py-3 flex items-center justify-center space-x-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
                                >
                                    {isCanceling ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            <span>Canceling...</span>
                                        </>
                                    ) : (
                                        <>
                                            <X className="w-5 h-5" />
                                            <span>Cancel Subscription</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        ) : (
                            <button
                                onClick={handleSubscribeClick}
                                disabled={isLoading}
                                className="btn-primary w-full text-lg py-3 flex items-center justify-center space-x-2 disabled:opacity-50"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        <span>Processing...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Start Your Premium Journey</span>
                                        <ArrowRight className="w-5 h-5 ml-2" />
                                    </>
                                )}
                            </button>
                        )}
                    </motion.div>
                </div>
            </section>
            <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
        </>
    );
}