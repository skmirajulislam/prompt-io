'use client';

import React, { useState } from 'react';
import { Plus, X, Save, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

interface PromptVersion {
    type: 'general' | 'zero-shot' | 'few-shot' | 'chain-of-thought' | 'json';
    content: string;
    price: number;
    isRequired: boolean;
    isPublicAccess: boolean;
}

interface CreatePromptVersionsProps {
    generalPromptContent: string;
    generalPrice: number;
    onVersionsChange: (versions: PromptVersion[]) => void;
}

const versionLabels = {
    'general': 'General Prompt',
    'zero-shot': 'Zero-shot Prompting',
    'few-shot': 'Few-shot Prompting',
    'chain-of-thought': 'Chain-of-Thought (CoT)',
    'json': 'JSON Prompting'
};

const versionDescriptions = {
    'general': 'Required base prompt that all users must purchase',
    'zero-shot': 'Direct task instruction without examples',
    'few-shot': 'Includes examples to guide AI response',
    'chain-of-thought': 'Encourages step-by-step reasoning',
    'json': 'Structured JSON format for precise control'
};

export function CreatePromptVersions({
    generalPromptContent,
    generalPrice,
    onVersionsChange
}: CreatePromptVersionsProps) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [versions, setVersions] = useState<PromptVersion[]>([
        {
            type: 'general',
            content: generalPromptContent,
            price: generalPrice,
            isRequired: true,
            isPublicAccess: false
        }
    ]);
    const [editingVersion, setEditingVersion] = useState<PromptVersion | null>(null);
    const [isEditing, setIsEditing] = useState(false);

    const availableTypes = Object.keys(versionLabels).filter(
        type => !versions.some(v => v.type === type)
    ) as Array<keyof typeof versionLabels>;

    // Update general version when props change
    React.useEffect(() => {
        setVersions(prev => prev.map(v =>
            v.type === 'general'
                ? { ...v, content: generalPromptContent, price: generalPrice }
                : v
        ));
    }, [generalPromptContent, generalPrice]);

    // Notify parent when versions change
    React.useEffect(() => {
        onVersionsChange(versions);
    }, [versions, onVersionsChange]);

    const handleAddVersion = (type: keyof typeof versionLabels) => {
        const newVersion: PromptVersion = {
            type,
            content: '',
            price: 10,
            isRequired: false,
            isPublicAccess: false
        };
        setEditingVersion(newVersion);
        setIsEditing(true);
    };

    const handleEditVersion = (version: PromptVersion) => {
        setEditingVersion({ ...version });
        setIsEditing(true);
    };

    const handleSaveVersion = () => {
        if (!editingVersion || !editingVersion.content.trim()) {
            toast.error('Content is required');
            return;
        }

        const isNewVersion = !versions.some(v => v.type === editingVersion.type);
        let updatedVersions;

        if (isNewVersion) {
            updatedVersions = [...versions, editingVersion];
        } else {
            updatedVersions = versions.map(v =>
                v.type === editingVersion.type ? editingVersion : v
            );
        }

        setVersions(updatedVersions);
        setIsEditing(false);
        setEditingVersion(null);
        toast.success(isNewVersion ? 'Version added' : 'Version updated');
    };

    const handleDeleteVersion = (type: string) => {
        if (type === 'general') {
            toast.error('Cannot delete the general prompt version');
            return;
        }

        const updatedVersions = versions.filter(v => v.type !== type);
        setVersions(updatedVersions);
        toast.success('Version deleted');
    };

    return (
        <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        Prompt Versions
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        Create different versions of your prompt for various use cases
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="flex items-center space-x-2 text-primary-600 hover:text-primary-700"
                >
                    <span className="text-sm">
                        {versions.length} version{versions.length !== 1 ? 's' : ''}
                    </span>
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
            </div>

            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-4"
                    >
                        {/* Add new version dropdown */}
                        {availableTypes.length > 0 && (
                            <div className="flex items-center space-x-2">
                                <select
                                    onChange={(e) => {
                                        if (e.target.value) {
                                            handleAddVersion(e.target.value as keyof typeof versionLabels);
                                            e.target.value = '';
                                        }
                                    }}
                                    value=""
                                    className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                                >
                                    <option value="" disabled>Add Version Type</option>
                                    {availableTypes.map(type => (
                                        <option key={type} value={type}>
                                            {versionLabels[type]}
                                        </option>
                                    ))}
                                </select>
                                <Plus className="w-4 h-4 text-gray-400" />
                            </div>
                        )}

                        {/* Existing Versions */}
                        <div className="space-y-3">
                            {versions.map((version) => (
                                <div
                                    key={version.type}
                                    className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 bg-white dark:bg-gray-800"
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <div>
                                            <h4 className="font-medium text-gray-900 dark:text-white">
                                                {versionLabels[version.type]}
                                                {version.isRequired && (
                                                    <span className="ml-2 text-xs bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 px-2 py-1 rounded">
                                                        Required
                                                    </span>
                                                )}
                                            </h4>
                                            <p className="text-xs text-gray-600 dark:text-gray-400">
                                                {versionDescriptions[version.type]}
                                            </p>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <span className="text-sm font-medium text-primary-600">
                                                ${version.price.toFixed(2)}
                                            </span>
                                            {version.isPublicAccess && (
                                                <span className="text-xs bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-2 py-1 rounded">
                                                    Free Access
                                                </span>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => handleEditVersion(version)}
                                                className="text-blue-600 hover:text-blue-800 text-xs"
                                            >
                                                Edit
                                            </button>
                                            {version.type !== 'general' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteVersion(version.type)}
                                                    className="text-red-600 hover:text-red-800 text-xs"
                                                >
                                                    Delete
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
                                        {version.content || 'No content provided'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Edit Modal */}
            <AnimatePresence>
                {isEditing && editingVersion && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                                    {versions.some(v => v.type === editingVersion.type) ? 'Edit' : 'Add'} {versionLabels[editingVersion.type]}
                                </h4>
                                <button
                                    type="button"
                                    onClick={() => setIsEditing(false)}
                                    className="text-gray-500 hover:text-gray-700"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Content *
                                    </label>
                                    <textarea
                                        value={editingVersion.content}
                                        onChange={(e) => setEditingVersion({ ...editingVersion, content: e.target.value })}
                                        className="w-full h-40 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                        placeholder="Enter the prompt content for this version..."
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            Price ($) *
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={editingVersion.price}
                                            onChange={(e) => setEditingVersion({ ...editingVersion, price: parseFloat(e.target.value) || 0 })}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                            disabled={editingVersion.type === 'general'}
                                        />
                                    </div>

                                    {editingVersion.type !== 'general' && (
                                        <div className="flex items-center">
                                            <label className="flex items-center space-x-2 text-sm text-gray-700 dark:text-gray-300 mt-6">
                                                <input
                                                    type="checkbox"
                                                    checked={editingVersion.isPublicAccess}
                                                    onChange={(e) => setEditingVersion({ ...editingVersion, isPublicAccess: e.target.checked })}
                                                    className="rounded"
                                                />
                                                <span>Free with general prompt</span>
                                            </label>
                                        </div>
                                    )}
                                </div>

                                {editingVersion.type !== 'general' && editingVersion.isPublicAccess && (
                                    <div className="flex items-center space-x-2 text-sm text-amber-600 dark:text-amber-400">
                                        <AlertCircle className="w-4 h-4" />
                                        <span>Users who purchase the general prompt will get free access to this version</span>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end space-x-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => setIsEditing(false)}
                                    className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSaveVersion}
                                    disabled={!editingVersion.content.trim()}
                                    className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
                                >
                                    <Save className="w-4 h-4" />
                                    <span>Save</span>
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
