'use client';

import { useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';

interface PurchaseButtonProps {
    promptId: string;
    price: number;
    isDisabled?: boolean;
}

export function PurchaseButton({ promptId, price, isDisabled = false }: PurchaseButtonProps) {
    const [isLoading, setIsLoading] = useState(false);

    const handlePurchase = async () => {
        if (isDisabled || isLoading) return;

        setIsLoading(true);
        try {
            const response = await fetch('/api/stripe/purchase-prompt', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ promptId }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to create checkout session');
            }

            // Redirect to Stripe checkout
            if (data.url) {
                window.location.href = data.url;
            } else {
                throw new Error('No checkout URL received');
            }
        } catch (error) {
            console.error('Purchase error:', error);
            toast.error(error instanceof Error ? error.message : 'Failed to initiate purchase');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <button
            onClick={handlePurchase}
            disabled={isDisabled || isLoading}
            className="btn-primary w-full text-lg py-3 flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
            <ShoppingCart className="w-5 h-5" />
            <span>
                {isLoading ? 'Processing...' : `Buy Prompt for $${price.toFixed(2)}`}
            </span>
        </button>
    );
}
