'use client';

import { useState, useCallback, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Copy, Check, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

interface PromptVersion {
    type: 'general' | 'zero-shot' | 'few-shot' | 'chain-of-thought' | 'json';
    content: string;
    price: number;
    isRequired: boolean;
    isPublicAccess: boolean;
}

interface SidebarPromptEditorProps {
    promptVersions: PromptVersion[];
    promptId: string;
}

const versionLabels = {
    'general': 'General',
    'zero-shot': 'Zero-shot',
    'few-shot': 'Few-shot',
    'chain-of-thought': 'Chain-of-Thought',
    'json': 'JSON'
};

export function SidebarPromptEditor({ promptVersions, promptId }: SidebarPromptEditorProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [editedVersions, setEditedVersions] = useState<Record<string, string>>({});
    const [saveTimeout, setSaveTimeout] = useState<NodeJS.Timeout | null>(null);
    const [copiedStates, setCopiedStates] = useState<Record<string, boolean>>({});
    const [isSaving, setIsSaving] = useState(false);

    // Ensure general prompt is first
    const sortedVersions = [...promptVersions].sort((a, b) => {
        if (a.type === 'general') return -1;
        if (b.type === 'general') return 1;
        return 0;
    });

    const currentVersion = sortedVersions[currentIndex];

    // Auto-save function
    const autoSave = useCallback(async (versionType: string, content: string) => {
        setIsSaving(true);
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
        } finally {
            setIsSaving(false);
        }
    }, [promptId]);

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
        return editedVersions[versionType] ?? currentVersion.content;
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
            toast.success('Copied to clipboard!');
            setTimeout(() => {
                setCopiedStates(prev => ({ ...prev, [type]: false }));
            }, 2000);
        } catch (error) {
            console.error('Copy error:', error);
            toast.error('Failed to copy');
        }
    };

    return (
        <div className="space-y-4">
            {/* Version Navigation */}
            <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Prompt Versions
                </h4>
                <div className="flex items-center space-x-1">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                        {currentIndex + 1} of {sortedVersions.length}
                    </span>
                    {isSaving && (
                        <Save className="w-3 h-3 text-blue-500 animate-pulse" />
                    )}
                </div>
            </div>

            {/* Navigation Controls */}
            <div className="flex items-center justify-between">
                <button
                    onClick={prevSlide}
                    disabled={sortedVersions.length <= 1}
                    className="p-1 rounded bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex-1 mx-2 text-center">
                    <h5 className="text-sm font-medium text-gray-900 dark:text-white">
                        {versionLabels[currentVersion.type]}
                    </h5>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                        ${currentVersion.price}
                    </div>
                </div>

                <button
                    onClick={nextSlide}
                    disabled={sortedVersions.length <= 1}
                    className="p-1 rounded bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    <ChevronRight className="w-4 h-4" />
                </button>
            </div>

            {/* Version Dots */}
            {sortedVersions.length > 1 && (
                <div className="flex justify-center space-x-1">
                    {sortedVersions.map((_, index) => (
                        <button
                            key={index}
                            onClick={() => setCurrentIndex(index)}
                            className={`w-2 h-2 rounded-full transition-colors ${index === currentIndex
                                    ? 'bg-primary-600'
                                    : 'bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500'
                                }`}
                        />
                    ))}
                </div>
            )}

            {/* Content Editor */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={currentIndex}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-3"
                >
                    <div className="relative">
                        <textarea
                            value={getCurrentContent(currentVersion.type)}
                            onChange={(e) => handleContentChange(currentVersion.type, e.target.value)}
                            className="w-full h-24 p-2 text-xs border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            placeholder={`Edit ${currentVersion.type} prompt...`}
                        />
                        <button
                            onClick={() => copyToClipboard(getCurrentContent(currentVersion.type), currentVersion.type)}
                            className="absolute top-2 right-2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                            title="Copy prompt"
                        >
                            {copiedStates[currentVersion.type] ? (
                                <Check className="w-3 h-3 text-green-500" />
                            ) : (
                                <Copy className="w-3 h-3" />
                            )}
                        </button>
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                        <span>
                            {currentVersion.type === 'general' && 'Required for all purchases'}
                            {currentVersion.isPublicAccess && currentVersion.type !== 'general' && 'Free with general'}
                        </span>
                        <span>
                            {getCurrentContent(currentVersion.type).length} chars
                        </span>
                    </div>
                </motion.div>
            </AnimatePresence>
        </div>
    );
}
