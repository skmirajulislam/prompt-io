'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Package, ShoppingCart, Crown } from 'lucide-react';
import toast from 'react-hot-toast';
import { calculateTotalCost, calculateBundleDiscount, PLATFORM_FEE } from '@/lib/publisherPlans';

interface PromptVersion {
    type: 'general' | 'zero-shot' | 'few-shot' | 'chain-of-thought' | 'json';
    content: string;
    price: number;
    isRequired: boolean;
    isPublicAccess: boolean;
}

interface PaymentSectionProps {
    promptId: string;
    price: number; // This is the general prompt price
    promptVersions: PromptVersion[];
    userPurchasedVersions: string[];
    isPurchased: boolean;
    hasActiveSubscription: boolean;
    isVerifiedAIExpert?: boolean;
    authorId?: string;
    currentUserId?: string;
}

const versionLabels = {
    'general': 'General',
    'zero-shot': 'Zero-shot',
    'few-shot': 'Few-shot',
    'chain-of-thought': 'CoT',
    'json': 'JSON'
};

export function PaymentSection({
    promptId,
    price,
    promptVersions,
    userPurchasedVersions,
    isPurchased,
    hasActiveSubscription,
    isVerifiedAIExpert = false,
    authorId,
    currentUserId
}: PaymentSectionProps) {
    const searchParams = useSearchParams();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);

        // Check for purchase success/cancel in URL params
        const purchase = searchParams.get('purchase');
        const sessionId = searchParams.get('session_id');

        if (purchase === 'success' && sessionId) {
            toast.success('Purchase successful! You now have access to this prompt.');
            // Clean up URL params
            const url = new URL(window.location.href);
            url.searchParams.delete('purchase');
            url.searchParams.delete('session_id');
            window.history.replaceState({}, '', url.toString());
        } else if (purchase === 'canceled') {
            toast.error('Purchase canceled.');
            // Clean up URL params
            const url = new URL(window.location.href);
            url.searchParams.delete('purchase');
            window.history.replaceState({}, '', url.toString());
        }
    }, [searchParams]);

    if (!mounted) {
        return null; // Prevent hydration mismatch
    }

    // Verified AI experts can view all prompts for free (except their own)
    const isOwnPrompt = authorId && currentUserId && authorId === currentUserId;
    const canViewForFree = isVerifiedAIExpert && !isOwnPrompt;

    // Calculate pricing for all versions with platform fees
    const unpurchasedVersions = promptVersions.filter(version => !userPurchasedVersions.includes(version.type));
    const unpurchasedPrices = unpurchasedVersions.map(v => v.price);

    // Calculate bundle pricing with discount and platform fees
    const bundleCalculation = calculateBundleDiscount(unpurchasedPrices);
    const { subtotal: remainingPrice, total: bundleTotal, discount: bundleDiscount, platformFees } = bundleCalculation;

    // Check if user has purchased all versions
    const hasAllVersions = promptVersions.every(version => userPurchasedVersions.includes(version.type));

    if (canViewForFree) {
        return (
            <div className="text-center py-3">
                <span className="block text-lg font-semibold text-green-600 dark:text-green-400 mb-2">
                    ✨ Verified AI Expert Access
                </span>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                    You can view this prompt for free as a verified AI expert!
                </span>
            </div>
        );
    }

    if (hasAllVersions) {
        return (
            <div className="text-center py-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <Package className="w-8 h-8 text-green-600 mx-auto mb-2" />
                <span className="block text-lg font-semibold text-green-600 dark:text-green-400 mb-1">
                    All Versions Purchased!
                </span>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                    You have access to all {promptVersions.length} prompt versions
                </span>
            </div>
        );
    }

    if (promptVersions.length === 0) {
        return (
            <span className="block text-center text-lg font-semibold text-secondary-600 dark:text-secondary-400 py-3">
                No versions available
            </span>
        );
    }

    // Show purchase options
    return (
        <div className="space-y-4">
            {/* Individual versions purchased info */}
            {userPurchasedVersions.length > 0 && (
                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3">
                    <div className="flex items-center space-x-2 mb-2">
                        <Crown className="w-4 h-4 text-green-600" />
                        <span className="text-sm font-medium text-green-700 dark:text-green-300">
                            Purchased Versions ({userPurchasedVersions.length}/{promptVersions.length})
                        </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                        {userPurchasedVersions.map(versionType => (
                            <span
                                key={versionType}
                                className="text-xs bg-green-100 dark:bg-green-800 text-green-700 dark:text-green-200 px-2 py-1 rounded"
                            >
                                {versionLabels[versionType as keyof typeof versionLabels]}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Purchase All Versions Button */}
            {unpurchasedVersions.length > 0 && (
                <div className="border-2 border-primary-200 dark:border-primary-700 rounded-lg p-4 bg-primary-50 dark:bg-primary-900/20">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <h4 className="font-semibold text-gray-900 dark:text-white flex items-center space-x-2">
                                <Package className="w-5 h-5 text-primary-600" />
                                <span>Purchase All Versions</span>
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                Unlock all {promptVersions.length} prompt versions
                            </p>
                        </div>
                        <div className="text-right">
                            <div className="text-lg font-bold text-primary-600">
                                ${bundleTotal.toFixed(2)}
                            </div>
                            {bundleDiscount > 0 && (
                                <>
                                    <div className="text-xs text-gray-500 line-through">
                                        ${(remainingPrice + platformFees).toFixed(2)}
                                    </div>
                                    <div className="text-xs text-green-600">
                                        Save ${bundleDiscount.toFixed(2)}
                                    </div>
                                </>
                            )}
                            <div className="text-xs text-gray-500">
                                +${platformFees.toFixed(2)} platform fee
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={() => handleBundlePurchase(unpurchasedVersions)}
                        className="w-full bg-primary-600 text-white py-3 rounded-lg hover:bg-primary-700 transition-colors flex items-center justify-center space-x-2"
                    >
                        <ShoppingCart className="w-5 h-5" />
                        <span>
                            Buy All for ${bundleTotal.toFixed(2)}
                        </span>
                    </button>
                    <p className="text-xs text-center text-gray-500 dark:text-gray-400 mt-2">
                        {bundleDiscount > 0 && (
                            <>Bundle discount applied • </>
                        )}
                        Platform fee: ${platformFees.toFixed(2)} • Includes: {unpurchasedVersions.map(v => versionLabels[v.type as keyof typeof versionLabels]).join(', ')}
                    </p>
                </div>
            )}

            {/* Bundle Purchase Option */}
            {unpurchasedVersions.length > 1 && (
                <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-800/50">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <h4 className="font-medium text-gray-900 dark:text-white flex items-center space-x-2">
                                <Package className="w-4 h-4 text-gray-600" />
                                <span>Remaining Bundle</span>
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                Get the {unpurchasedVersions.length} remaining versions
                            </p>
                        </div>
                        <div className="text-right">
                            <div className="text-xs text-gray-500 line-through">
                                ${remainingPrice.toFixed(2)}
                            </div>
                            <div className="text-base font-semibold text-gray-700 dark:text-gray-300">
                                ${(remainingPrice * 0.9).toFixed(2)}
                            </div>
                            <div className="text-xs text-green-600">
                                Save ${(remainingPrice * 0.1).toFixed(2)}
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={() => handleBundlePurchase(unpurchasedVersions)}
                        className="w-full bg-gray-600 text-white py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center justify-center space-x-2"
                    >
                        <ShoppingCart className="w-4 h-4" />
                        <span>Buy Remaining for ${(remainingPrice * 0.9).toFixed(2)}</span>
                    </button>
                    <p className="text-xs text-center text-gray-500 dark:text-gray-400 mt-2">
                        Includes: {unpurchasedVersions.map(v => versionLabels[v.type as keyof typeof versionLabels]).join(', ')}
                    </p>
                </div>
            )}

            {/* Individual Purchase Info */}
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Or purchase individually:
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    Use the version slider above to view and purchase specific prompt types
                </p>
                <div className="space-y-2">
                    {unpurchasedVersions.map(version => (
                        <div key={version.type} className="flex justify-between items-center text-sm">
                            <span className="text-gray-700 dark:text-gray-300">
                                {versionLabels[version.type as keyof typeof versionLabels]}
                            </span>
                            <span className="font-medium text-primary-600">
                                ${version.price.toFixed(2)}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );

    // Helper function to handle bundle purchase
    async function handleBundlePurchase(versions: PromptVersion[]) {
        try {
            const versionTypes = versions.map(v => v.type);
            const totalPrice = versions.reduce((sum, v) => sum + v.price, 0) * 0.9; // 10% discount

            const response = await fetch(`/api/prompts/${promptId}/purchase-bundle`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    versionTypes,
                    totalPrice
                }),
            });

            if (response.ok) {
                const { sessionUrl } = await response.json();
                window.location.href = sessionUrl;
            } else {
                const error = await response.json();
                toast.error(error.message || 'Failed to initiate purchase');
            }
        } catch (error) {
            console.error('Bundle purchase error:', error);
            toast.error('An unexpected error occurred');
        }
    }
}
