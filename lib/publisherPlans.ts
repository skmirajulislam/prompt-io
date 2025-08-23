// Publisher plan configurations and platform settings

export const PLATFORM_FEE = 0.85; // $0.85 per prompt purchase

export const PUBLISHER_PLANS = {
    free: {
        name: 'Free',
        price: 0,
        monthlyPromptLimit: 5,
        features: [
            '5 prompts per month',
            'Basic analytics',
            'Community support'
        ],
        badge: null,
        hasAISuggestions: false,
        hasPremiumLogo: false,
        hasStarMark: false,
        isStarCategory: false
    },
    gold: {
        name: 'Gold',
        price: 12, // $12/month
        monthlyPromptLimit: 50,
        features: [
            '50 prompts per month',
            'AI suggestions for prompt optimization',
            'Premium logo on profile',
            'Priority support',
            'Advanced analytics'
        ],
        badge: 'gold',
        hasAISuggestions: true,
        hasPremiumLogo: true,
        hasStarMark: false,
        isStarCategory: false
    },
    platinum: {
        name: 'Platinum',
        price: 25, // $25/month
        monthlyPromptLimit: 100,
        features: [
            '100 prompts per month',
            'AI suggestions for prompt optimization',
            'Premium logo on profile',
            'Star mark on all prompts',
            'Priority customer support',
            'Advanced analytics & insights',
            'Custom branding options'
        ],
        badge: 'platinum',
        hasAISuggestions: true,
        hasPremiumLogo: true,
        hasStarMark: true,
        isStarCategory: false
    },
    gem: {
        name: 'Gem',
        price: 50, // Assuming higher price for premium tier
        monthlyPromptLimit: 300,
        features: [
            '300 prompts per month',
            'AI suggestions for prompt optimization',
            'Special gem badge on profile',
            'Star mark on all prompts',
            'Featured in star category on homepage',
            'Dedicated account manager',
            'Custom branding & white-label options',
            'API access for bulk operations'
        ],
        badge: 'gem',
        hasAISuggestions: true,
        hasPremiumLogo: true,
        hasStarMark: true,
        isStarCategory: true
    }
} as const;

export type PublisherPlan = keyof typeof PUBLISHER_PLANS;

/**
 * Get publisher plan details by plan name
 */
export function getPublisherPlan(planName: PublisherPlan) {
    return PUBLISHER_PLANS[planName];
}

/**
 * Check if user can publish more prompts this month
 */
export function canPublishPrompt(user: {
    monthlyPromptsPublished: number;
    monthlyPromptLimit: number;
    lastPromptCountReset?: Date;
}) {
    // Check if we need to reset monthly count
    const now = new Date();
    const lastReset = user.lastPromptCountReset ? new Date(user.lastPromptCountReset) : null;

    if (!lastReset ||
        now.getMonth() !== lastReset.getMonth() ||
        now.getFullYear() !== lastReset.getFullYear()) {
        // Need to reset count for new month
        return true;
    }

    return user.monthlyPromptsPublished < user.monthlyPromptLimit;
}

/**
 * Get remaining prompts for current month
 */
export function getRemainingPrompts(user: {
    monthlyPromptsPublished: number;
    monthlyPromptLimit: number;
    lastPromptCountReset?: Date;
}) {
    // Check if we need to reset monthly count
    const now = new Date();
    const lastReset = user.lastPromptCountReset ? new Date(user.lastPromptCountReset) : null;

    if (!lastReset ||
        now.getMonth() !== lastReset.getMonth() ||
        now.getFullYear() !== lastReset.getFullYear()) {
        // New month, full limit available
        return user.monthlyPromptLimit;
    }

    return Math.max(0, user.monthlyPromptLimit - user.monthlyPromptsPublished);
}

/**
 * Calculate total cost including platform fee
 */
export function calculateTotalCost(promptPrice: number, quantity: number = 1) {
    const subtotal = promptPrice * quantity;
    const platformFees = PLATFORM_FEE * quantity;
    return {
        subtotal,
        platformFees,
        total: subtotal + platformFees
    };
}

/**
 * Calculate bundle discount for multiple prompt purchases
 */
export function calculateBundleDiscount(promptPrices: number[]) {
    const subtotal = promptPrices.reduce((sum, price) => sum + price, 0);
    const platformFees = PLATFORM_FEE * promptPrices.length;

    // Apply 10% discount for 3+ prompts, 15% for 5+ prompts
    let discountRate = 0;
    if (promptPrices.length >= 5) {
        discountRate = 0.15;
    } else if (promptPrices.length >= 3) {
        discountRate = 0.10;
    }

    const discount = subtotal * discountRate;
    const total = subtotal - discount + platformFees;

    return {
        subtotal,
        discount,
        platformFees,
        total,
        discountRate
    };
}
