'use client';

import { Crown, Gem, Star, Badge, TrendingUp, Calendar, DollarSign } from 'lucide-react';
import { PUBLISHER_PLANS, PublisherPlan, getPublisherPlan, getRemainingPrompts } from '@/lib/publisherPlans';

interface PublisherDashboardProps {
    user: {
        publisherPlan: PublisherPlan;
        monthlyPromptsPublished: number;
        monthlyPromptLimit: number;
        lastPromptCountReset?: Date;
        publisherSubscriptionEnd?: Date;
    };
}

const PlanIcons = {
    free: null,
    gold: Crown,
    platinum: Star,
    gem: Gem
} as const;

const PlanColors = {
    free: 'bg-gray-100 text-gray-800 border-gray-200',
    gold: 'bg-gradient-to-r from-yellow-100 to-amber-100 text-yellow-800 border-yellow-200',
    platinum: 'bg-gradient-to-r from-purple-100 to-indigo-100 text-purple-800 border-purple-200',
    gem: 'bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-800 border-emerald-200'
} as const;

export function PublisherDashboard({ user }: PublisherDashboardProps) {
    const currentPlan = getPublisherPlan(user.publisherPlan);
    const remainingPrompts = getRemainingPrompts(user);

    const handleUpgrade = async (planName: PublisherPlan) => {
        if (planName === 'free') return;

        try {
            const response = await fetch('/api/publisher/upgrade', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ plan: planName }),
            });

            if (response.ok) {
                const { sessionUrl } = await response.json();
                window.location.href = sessionUrl;
            }
        } catch (error) {
            console.error('Upgrade error:', error);
        }
    };

    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    Publisher Dashboard
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                    Manage your publishing plan and track your prompt limits
                </p>
            </div>

            {/* Current Plan Status */}
            <div className={`rounded-xl p-6 mb-8 border-2 ${PlanColors[user.publisherPlan]}`}>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                        {(() => {
                            const IconComponent = PlanIcons[user.publisherPlan];
                            return IconComponent ? <IconComponent className="w-6 h-6" /> : null;
                        })()}
                        <div>
                            <h2 className="text-xl font-bold">{currentPlan.name} Plan</h2>
                            <p className="text-sm opacity-80">
                                {user.publisherPlan === 'free' ? 'Free tier' : `$${currentPlan.price}/month`}
                            </p>
                        </div>
                    </div>
                    {user.publisherPlan !== 'free' && user.publisherSubscriptionEnd && (
                        <div className="text-right">
                            <div className="text-sm opacity-80">Expires</div>
                            <div className="font-semibold">
                                {new Date(user.publisherSubscriptionEnd).toLocaleDateString()}
                            </div>
                        </div>
                    )}
                </div>

                {/* Usage Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white/20 rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                            <TrendingUp className="w-4 h-4" />
                            <span className="text-sm font-medium">This Month</span>
                        </div>
                        <div className="text-2xl font-bold">
                            {user.monthlyPromptsPublished}/{user.monthlyPromptLimit}
                        </div>
                        <div className="text-xs opacity-80">Prompts published</div>
                    </div>

                    <div className="bg-white/20 rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                            <Calendar className="w-4 h-4" />
                            <span className="text-sm font-medium">Remaining</span>
                        </div>
                        <div className="text-2xl font-bold text-green-600">
                            {remainingPrompts}
                        </div>
                        <div className="text-xs opacity-80">Prompts left</div>
                    </div>

                    <div className="bg-white/20 rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                            <Badge className="w-4 h-4" />
                            <span className="text-sm font-medium">Features</span>
                        </div>
                        <div className="text-sm">
                            {currentPlan.hasAISuggestions && '✓ AI Suggestions'}
                            {currentPlan.hasPremiumLogo && ', Premium Logo'}
                            {currentPlan.hasStarMark && ', Star Mark'}
                        </div>
                    </div>
                </div>
            </div>

            {/* Upgrade Options */}
            <div className="mb-8">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                    Publisher Plans
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {Object.entries(PUBLISHER_PLANS).map(([planKey, plan]) => {
                        const planName = planKey as PublisherPlan;
                        const IconComponent = PlanIcons[planName];
                        const isCurrentPlan = user.publisherPlan === planName;

                        return (
                            <div
                                key={planName}
                                className={`rounded-lg border-2 p-4 transition-all ${isCurrentPlan
                                        ? PlanColors[planName]
                                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-primary-300'
                                    }`}
                            >
                                <div className="text-center mb-4">
                                    {IconComponent && <IconComponent className="w-8 h-8 mx-auto mb-2" />}
                                    <h4 className="font-bold text-lg">{plan.name}</h4>
                                    <div className="text-2xl font-bold text-primary-600">
                                        {plan.price === 0 ? 'Free' : `$${plan.price}`}
                                        {plan.price > 0 && <span className="text-sm text-gray-500">/month</span>}
                                    </div>
                                </div>

                                <ul className="space-y-2 mb-4 text-sm">
                                    {plan.features.map((feature, index) => (
                                        <li key={index} className="flex items-start space-x-2">
                                            <span className="text-green-500 text-xs">✓</span>
                                            <span>{feature}</span>
                                        </li>
                                    ))}
                                </ul>

                                {!isCurrentPlan && planName !== 'free' && (
                                    <button
                                        onClick={() => handleUpgrade(planName)}
                                        className="w-full bg-primary-600 text-white py-2 rounded-lg hover:bg-primary-700 transition-colors"
                                    >
                                        Upgrade to {plan.name}
                                    </button>
                                )}

                                {isCurrentPlan && (
                                    <div className="w-full bg-gray-300 text-gray-600 py-2 rounded-lg text-center font-medium">
                                        Current Plan
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Platform Fee Information */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
                <div className="flex items-start space-x-3">
                    <DollarSign className="w-5 h-5 text-blue-600 mt-1" />
                    <div>
                        <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
                            Platform Fees
                        </h4>
                        <p className="text-sm text-blue-800 dark:text-blue-200 mb-2">
                            A platform fee of <strong>$0.85</strong> is automatically added to each prompt purchase
                            to cover payment processing, hosting, and platform maintenance.
                        </p>
                        <p className="text-xs text-blue-700 dark:text-blue-300">
                            This fee is transparent to buyers and helps us maintain a high-quality marketplace for everyone.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
