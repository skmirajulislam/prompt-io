'use client';

import { useState } from 'react';
import { Copy, Check, Lock } from 'lucide-react';
import toast from 'react-hot-toast';

interface PromptContentProps {
    content: string;
    description: string;
    canView: boolean;
    isPurchased: boolean;
    hasActiveSubscription: boolean;
    isVerifiedAIExpert: boolean;
}

/**
 * Component to display prompt content with copy functionality
 */
export function PromptContent({
    content,
    description,
    canView,
    isPurchased,
    hasActiveSubscription,
    isVerifiedAIExpert
}: PromptContentProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(content);
            setCopied(true);
            toast.success('Prompt copied to clipboard!');
            setTimeout(() => setCopied(false), 2000);
        } catch (error) {
            console.error('Failed to copy:', error);
            toast.error('Failed to copy prompt');
        }
    };

    const getAccessReason = () => {
        if (isPurchased) return 'You have purchased this prompt';
        if (hasActiveSubscription) return 'Included with your subscription';
        if (isVerifiedAIExpert) return 'Available to verified AI experts';
        return null;
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    Prompt Content
                </h3>
                {canView && (
                    <button
                        onClick={handleCopy}
                        className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                        title="Copy prompt to clipboard"
                    >
                        {copied ? (
                            <>
                                <Check className="w-4 h-4" />
                                <span>Copied!</span>
                            </>
                        ) : (
                            <>
                                <Copy className="w-4 h-4" />
                                <span>Copy</span>
                            </>
                        )}
                    </button>
                )}
            </div>

            {/* Description - always visible */}
            <div className="mb-6">
                <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    Description
                </h4>
                <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                    {description}
                </p>
            </div>

            {/* Prompt Content - conditional visibility */}
            <div>
                <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    Full Prompt
                </h4>

                {canView ? (
                    <div className="space-y-4">
                        {/* Access status indicator */}
                        <div className="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-700 rounded-lg p-3">
                            <p className="text-green-700 dark:text-green-300 text-sm font-medium">
                                ✓ {getAccessReason()}
                            </p>
                        </div>

                        {/* Prompt content */}
                        <div className="relative">
                            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border">
                                <pre className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200 font-mono leading-relaxed">
                                    {content}
                                </pre>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-8 text-center border">
                        <Lock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                            Premium Content
                        </h4>
                        <p className="text-gray-600 dark:text-gray-400 mb-4">
                            Purchase this prompt to access the full content and copy functionality.
                        </p>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                            <p>• High-quality, tested prompt</p>
                            <p>• Ready to use with AI models</p>
                            <p>• Copy to clipboard feature</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
