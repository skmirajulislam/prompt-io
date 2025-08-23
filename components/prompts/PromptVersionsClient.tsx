'use client';

import { useState } from 'react';
import { PromptVersionSlider } from './PromptVersionSlider';
import toast from 'react-hot-toast';
import { useSession } from 'next-auth/react';
import { calculateTotalCost } from '@/lib/publisherPlans';

interface PromptVersion {
    type: 'general' | 'zero-shot' | 'few-shot' | 'chain-of-thought' | 'json';
    content: string;
    price: number;
    isRequired: boolean;
    isPublicAccess: boolean;
}

interface PromptVersionsClientProps {
    promptId: string;
    promptVersions: PromptVersion[];
    initialUserPurchasedVersions: string[];
    isCreator?: boolean; // New prop to determine if user is the creator
}

export function PromptVersionsClient({
    promptId,
    promptVersions,
    initialUserPurchasedVersions,
    isCreator = false
}: PromptVersionsClientProps) {
    const { data: session } = useSession();
    const [userPurchasedVersions] = useState(initialUserPurchasedVersions);
    const [isProcessingPurchase, setIsProcessingPurchase] = useState(false);

    const handlePurchaseClick = async (versionType: string, price: number) => {
        if (!session) {
            toast.error('Please sign in to purchase');
            return;
        }

        if (userPurchasedVersions.includes(versionType)) {
            toast.error('You already own this version');
            return;
        }

        setIsProcessingPurchase(true);

        try {
            // Calculate total cost including platform fee
            const { total, platformFees } = calculateTotalCost(price);

            // Create a payment intent for the specific version
            const response = await fetch(`/api/prompts/${promptId}/purchase-version`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    versionType,
                    price,
                    totalWithFees: total,
                    platformFees
                }),
            });

            if (response.ok) {
                const { sessionUrl } = await response.json();

                // Redirect to Stripe checkout
                if (sessionUrl) {
                    window.location.href = sessionUrl;
                } else {
                    toast.error('Failed to create payment session');
                    setIsProcessingPurchase(false);
                }
            } else {
                const error = await response.json();
                toast.error(error.message || 'Failed to initiate purchase');
                setIsProcessingPurchase(false);
            }
        } catch (error) {
            console.error('Purchase error:', error);
            toast.error('An unexpected error occurred');
        } finally {
            if (!isProcessingPurchase) {
                setIsProcessingPurchase(false);
            }
        }
    };

    return (
        <PromptVersionSlider
            promptVersions={promptVersions}
            userPurchasedVersions={userPurchasedVersions}
            onPurchaseClick={handlePurchaseClick}
            isCreator={isCreator}
            promptId={promptId}
        />
    );
}
