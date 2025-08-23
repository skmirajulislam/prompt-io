'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Edit3, Save, X } from 'lucide-react';
import toast from 'react-hot-toast';

interface EditablePromptProps {
    promptId: string;
    initialTitle: string;
    initialDescription: string;
    initialContent: string;
    initialPrice: number;
    isCreator: boolean;
}

export function EditablePrompt({
    promptId,
    initialTitle,
    initialDescription,
    initialContent,
    initialPrice,
    isCreator
}: EditablePromptProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [title, setTitle] = useState(initialTitle);
    const [description, setDescription] = useState(initialDescription);
    const [content, setContent] = useState(initialContent);
    const [price, setPrice] = useState(initialPrice);
    const [isSaving, setIsSaving] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);

    // Auto-save functionality
    useEffect(() => {
        if (!isCreator || !hasChanges) return;

        const autoSaveTimeout = setTimeout(async () => {
            if (hasChanges) {
                await handleSave(true); // Silent save
            }
        }, 2000); // Auto-save after 2 seconds of inactivity

        return () => clearTimeout(autoSaveTimeout);
    }, [title, description, content, price, hasChanges, isCreator]);

    // Track changes
    useEffect(() => {
        const hasChanged =
            title !== initialTitle ||
            description !== initialDescription ||
            content !== initialContent ||
            price !== initialPrice;

        setHasChanges(hasChanged);
    }, [title, description, content, price, initialTitle, initialDescription, initialContent, initialPrice]);

    const handleSave = useCallback(async (silent = false) => {
        if (!hasChanges) return;

        setIsSaving(true);
        try {
            const response = await fetch(`/api/prompts/${promptId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    title,
                    description,
                    content,
                    price
                }),
            });

            if (response.ok) {
                setHasChanges(false);
                if (!silent) {
                    toast.success('Prompt updated successfully!');
                    setIsEditing(false);
                }
            } else {
                const error = await response.json();
                toast.error(error.message || 'Failed to update prompt');
            }
        } catch (error) {
            console.error('Error updating prompt:', error);
            toast.error('Failed to update prompt');
        } finally {
            setIsSaving(false);
        }
    }, [promptId, title, description, content, price, hasChanges]);

    const handleCancel = () => {
        setTitle(initialTitle);
        setDescription(initialDescription);
        setContent(initialContent);
        setPrice(initialPrice);
        setHasChanges(false);
        setIsEditing(false);
    };

    if (!isCreator) {
        return (
            <div>
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
                    {title}
                </h1>
                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6 mb-6">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
                        Description
                    </h2>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                        {description}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div>
            {/* Title Section */}
            <div className="flex items-center justify-between mb-4">
                {isEditing ? (
                    <div className="flex-1 mr-4">
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="text-3xl md:text-4xl font-bold bg-transparent border-b-2 border-primary-500 focus:outline-none focus:border-primary-600 text-gray-900 dark:text-white w-full"
                            placeholder="Enter prompt title..."
                        />
                    </div>
                ) : (
                    <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white flex-1">
                        {title}
                    </h1>
                )}

                <div className="flex items-center space-x-2">
                    {hasChanges && (
                        <span className="text-sm text-orange-600 dark:text-orange-400 flex items-center">
                            {isSaving ? (
                                <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-orange-600 mr-1"></div>
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <div className="w-2 h-2 bg-orange-500 rounded-full mr-1"></div>
                                    Unsaved changes
                                </>
                            )}
                        </span>
                    )}

                    {isEditing ? (
                        <div className="flex space-x-2">
                            <button
                                onClick={() => handleSave()}
                                disabled={isSaving || !hasChanges}
                                className="btn-primary flex items-center space-x-1 text-sm px-3 py-1"
                            >
                                <Save className="w-4 h-4" />
                                <span>Save</span>
                            </button>
                            <button
                                onClick={handleCancel}
                                className="btn-secondary flex items-center space-x-1 text-sm px-3 py-1"
                            >
                                <X className="w-4 h-4" />
                                <span>Cancel</span>
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={() => setIsEditing(true)}
                            className="btn-secondary flex items-center space-x-1 text-sm px-3 py-1"
                        >
                            <Edit3 className="w-4 h-4" />
                            <span>Edit</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Description Section */}
            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6 mb-6">
                <div className="flex items-center justify-between mb-3">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                        Description
                    </h2>
                </div>

                {isEditing ? (
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={4}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                        placeholder="Enter description..."
                    />
                ) : (
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                        {description}
                    </p>
                )}
            </div>

            {/* Price Section (if editing) */}
            {isEditing && (
                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6 mb-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                        Price
                    </h3>
                    <div className="flex items-center space-x-2">
                        <span className="text-gray-600 dark:text-gray-400">$</span>
                        <input
                            type="number"
                            value={price}
                            onChange={(e) => setPrice(Number(e.target.value))}
                            min="0"
                            max="10"
                            step="0.01"
                            className="w-32 p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                            (Set to 0 for free)
                        </span>
                    </div>
                </div>
            )}

            {/* Content Section */}
            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6 mb-6">
                <div className="flex items-center justify-between mb-3">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                        Prompt Content
                    </h2>
                </div>

                {isEditing ? (
                    <textarea
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        rows={8}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono text-sm resize-none"
                        placeholder="Enter your prompt content..."
                    />
                ) : (
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                        <pre className="whitespace-pre-wrap font-mono text-sm text-gray-900 dark:text-white overflow-x-auto">
                            {content}
                        </pre>
                    </div>
                )}
            </div>
        </div>
    );
}
