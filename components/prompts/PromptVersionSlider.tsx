'use client';

import { useState, useCallback, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Lock, Copy, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useSession } from 'next-auth/react';

interface PromptVersion {
    type: 'general' | 'zero-shot' | 'few-shot' | 'chain-of-thought' | 'json';
    content: string;
    price: number;
    isRequired: boolean;
    isPublicAccess: boolean;
}

interface PromptVersionSliderProps {
    promptVersions: PromptVersion[];
    userPurchasedVersions: string[];
    onPurchaseClick: (versionType: string, price: number) => void;
    isCreator?: boolean;
    promptId?: string;
}

const versionLabels = {
    'general': 'General Prompt',
    'zero-shot': 'Zero-shot Prompting',
    'few-shot': 'Few-shot Prompting',
    'chain-of-thought': 'Chain-of-Thought (CoT)',
    'json': 'JSON Prompting'
};

const versionDescriptions = {
    'general': 'Standard prompt format for general use',
    'zero-shot': 'Direct task instruction without examples',
    'few-shot': 'Includes examples to guide AI response',
    'chain-of-thought': 'Encourages step-by-step reasoning',
    'json': 'Structured JSON format for precise control'
};

export function PromptVersionSlider({
    promptVersions,
    userPurchasedVersions,
    onPurchaseClick,
    isCreator = false,
    promptId
}: PromptVersionSliderProps) {
    const { data: session } = useSession();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [copiedStates, setCopiedStates] = useState<Record<string, boolean>>({});
    const [editedVersions, setEditedVersions] = useState<Record<string, string>>({});
    const [saveTimeout, setSaveTimeout] = useState<NodeJS.Timeout | null>(null);

    // Ensure general prompt is first
    const sortedVersions = [...promptVersions].sort((a, b) => {
        if (a.type === 'general') return -1;
        if (b.type === 'general') return 1;
        return 0;
    });

    const currentVersion = sortedVersions[currentIndex];
    const hasPurchasedGeneral = userPurchasedVersions.includes('general');
    const hasPurchasedCurrent = userPurchasedVersions.includes(currentVersion?.type);
    const canAccess = hasPurchasedCurrent || (hasPurchasedGeneral && currentVersion?.isPublicAccess);

    // Auto-save function for creator edits
    const autoSave = useCallback(async (versionType: string, content: string) => {
        if (!isCreator || !promptId) return;

        try {
            const response = await fetch(`/api/prompts/${promptId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    [`promptVersions.${versionType}.content`]: content
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to save');
            }

            toast.success('Auto-saved', { duration: 1000 });
        } catch (error) {
            console.error('Auto-save error:', error);
            toast.error('Failed to auto-save');
        }
    }, [isCreator, promptId]);

    // Handle content change with debounced auto-save
    const handleContentChange = useCallback((versionType: string, content: string) => {
        // Update local state immediately
        setEditedVersions(prev => ({
            ...prev,
            [versionType]: content
        }));

        // Clear existing timeout
        if (saveTimeout) {
            clearTimeout(saveTimeout);
        }

        // Set new timeout for auto-save
        const timeout = setTimeout(() => {
            autoSave(versionType, content);
        }, 2000);

        setSaveTimeout(timeout);
    }, [autoSave, saveTimeout]);

    // Get current content (edited or original)
    const getCurrentContent = (versionType: string) => {
        return editedVersions[versionType] || currentVersion.content;
    };

    // Cleanup timeout on unmount
    useEffect(() => {
        return () => {
            if (saveTimeout) {
                clearTimeout(saveTimeout);
            }
        };
    }, [saveTimeout]);

    const nextSlide = () => {
        setCurrentIndex((prev) => (prev + 1) % sortedVersions.length);
    };

    const prevSlide = () => {
        setCurrentIndex((prev) => (prev - 1 + sortedVersions.length) % sortedVersions.length);
    };

    const copyToClipboard = async (content: string, type: string) => {
        try {
            await navigator.clipboard.writeText(content);
            setCopiedStates(prev => ({ ...prev, [type]: true }));
            toast.success('Prompt copied to clipboard!');

            // Reset copied state after 2 seconds
            setTimeout(() => {
                setCopiedStates(prev => ({ ...prev, [type]: false }));
            }, 2000);
        } catch {
            toast.error('Failed to copy prompt');
        }
    };

    if (!sortedVersions.length) {
        return (
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-8 text-center">
                <p className="text-gray-600 dark:text-gray-400">No prompt versions available</p>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    Prompt Versions
                </h3>
                <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                        {currentIndex + 1} of {sortedVersions.length}
                    </span>
                </div>
            </div>

            {/* Version Navigation */}
            <div className="flex items-center justify-between mb-6">
                <button
                    onClick={prevSlide}
                    disabled={sortedVersions.length <= 1}
                    className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    <ChevronLeft className="w-5 h-5" />
                </button>

                <div className="flex-1 mx-4">
                    <div className="text-center">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                            {versionLabels[currentVersion.type]}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            {versionDescriptions[currentVersion.type]}
                        </p>
                    </div>
                </div>

                <button
                    onClick={nextSlide}
                    disabled={sortedVersions.length <= 1}
                    className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    <ChevronRight className="w-5 h-5" />
                </button>
            </div>

            {/* Version Dots Indicator */}
            {sortedVersions.length > 1 && (
                <div className="flex justify-center space-x-2 mb-6">
                    {sortedVersions.map((_, index) => (
                        <button
                            key={index}
                            onClick={() => setCurrentIndex(index)}
                            className={`w-3 h-3 rounded-full transition-colors ${index === currentIndex
                                ? 'bg-primary-600'
                                : 'bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500'
                                }`}
                        />
                    ))}
                </div>
            )}

            {/* Content Area */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={currentIndex}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-4"
                >
                    {/* Access Status */}
                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="flex items-center space-x-3">
                            {canAccess ? (
                                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                            ) : (
                                <Lock className="w-4 h-4 text-gray-500" />
                            )}
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                                {canAccess ? 'Available' : 'Locked'}
                            </span>
                        </div>

                        <div className="flex items-center space-x-4">
                            {currentVersion.price > 0 && (
                                <span className="text-lg font-bold text-primary-600 dark:text-primary-400">
                                    ${currentVersion.price}
                                </span>
                            )}

                            {currentVersion.isPublicAccess && hasPurchasedGeneral && (
                                <span className="text-xs bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-2 py-1 rounded">
                                    Free with General
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Content Display */}
                    <div className="relative">
                        {canAccess ? (
                            <div className="space-y-4">
                                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 relative">
                                    <div className="flex items-start justify-between">
                                        <pre className="whitespace-pre-wrap text-sm text-gray-900 dark:text-white font-mono leading-relaxed flex-1 pr-4">
                                            {getCurrentContent(currentVersion.type)}
                                        </pre>
                                        <button
                                            onClick={() => copyToClipboard(getCurrentContent(currentVersion.type), currentVersion.type)}
                                            className="flex-shrink-0 p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                                            title="Copy prompt"
                                        >
                                            {copiedStates[currentVersion.type] ? (
                                                <Check className="w-5 h-5 text-green-500" />
                                            ) : (
                                                <Copy className="w-5 h-5" />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-8 text-center">
                                {isCreator ? (
                                    // Creator view - show editable interface
                                    <div className="space-y-4">
                                        <div className="text-left">
                                            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                                                Edit {versionLabels[currentVersion.type]}
                                            </h4>
                                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                                                {versionDescriptions[currentVersion.type]}
                                            </p>
                                            <textarea
                                                value={getCurrentContent(currentVersion.type)}
                                                onChange={(e) => handleContentChange(currentVersion.type, e.target.value)}
                                                className="w-full h-32 p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-none"
                                                placeholder={`Enter your ${currentVersion.type} prompt here...`}
                                            />
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div className="text-sm text-gray-500 dark:text-gray-400">
                                                Price: ${currentVersion.price}
                                            </div>
                                            <button
                                                onClick={() => copyToClipboard(getCurrentContent(currentVersion.type), currentVersion.type)}
                                                className="flex items-center space-x-2 px-3 py-1 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                                                title="Copy prompt"
                                            >
                                                {copiedStates[currentVersion.type] ? (
                                                    <>
                                                        <Check className="w-4 h-4 text-green-500" />
                                                        <span>Copied!</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy className="w-4 h-4" />
                                                        <span>Copy</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    // User view - show purchase interface
                                    <>
                                        <Lock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                                            Content Locked
                                        </h4>
                                        <p className="text-gray-600 dark:text-gray-400 mb-6">
                                            {currentVersion.isPublicAccess && !hasPurchasedGeneral
                                                ? 'Purchase the general prompt to unlock this version'
                                                : 'Purchase this version to view the content'
                                            }
                                        </p>

                                        {session && (
                                            <button
                                                onClick={() => onPurchaseClick(currentVersion.type, currentVersion.price)}
                                                className="bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 transition-colors"
                                            >
                                                Purchase for ${currentVersion.price}
                                            </button>
                                        )}
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Version Type Info */}
                    <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
                        {currentVersion.type === 'general' && 'Required for all purchases'}
                        {currentVersion.isPublicAccess && currentVersion.type !== 'general' && 'Free access with general prompt'}
                    </div>
                </motion.div>
            </AnimatePresence>
        </div>
    );
}
