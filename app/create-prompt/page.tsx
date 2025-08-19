
'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { PlusCircle, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { AuthModal } from '@/components/auth/AuthModal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { CreatePromptVersions } from '@/components/prompts/CreatePromptVersions';
import { validatePromptData } from '@/lib/validations';
import Image from 'next/image';
import type { Session } from 'next-auth';

interface PromptVersion {
    type: 'general' | 'zero-shot' | 'few-shot' | 'chain-of-thought' | 'json';
    content: string;
    price: number;
    isRequired: boolean;
    isPublicAccess: boolean;
}

interface PromptFormData {
    title: string;
    description: string;
    promptText: string;
    category: string;
    price: number;
    targetModels: string[];
    images: FileList;
}

const AI_MODELS = [
    'ChatGPT', 'Gemini', 'DALL-E', 'Midjourney', 'Stable Diffusion',
    'Leonardo AI', 'Sora', 'Claude', 'Luma AI'
];

const CATEGORIES = [
    'writing', 'marketing', 'design', 'coding', 'business', 'education',
    'creative', 'productivity', 'social-media', 'research', 'entertainment', 'other'
];

/**
 * Page for AI Experts to create and publish new prompts
 */
export default function CreatePromptPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);
    const [isUploadingImages, setIsUploadingImages] = useState(false);
    const [promptVersions, setPromptVersions] = useState<PromptVersion[]>([]);

    const {
        register,
        handleSubmit,
        watch,
        setValue,
        formState: { errors, isSubmitting }
    } = useForm<PromptFormData>({
        defaultValues: {
            price: 0,
            targetModels: [],
            category: '',
        }
    });

    // Watch for changes in form fields
    const watchedImages = watch('images');
    const watchedPromptText = watch('promptText');
    const watchedPrice = watch('price');

    // Handle image file selection and preview generation
    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const filesArray = Array.from(e.target.files);
            if (filesArray.length > 3) {
                toast.error('You can upload a maximum of 3 images.');
                e.target.value = ''; // Clear the input
                setImagePreviews([]);
                return;
            }

            const newPreviews: string[] = [];
            filesArray.forEach(file => {
                newPreviews.push(URL.createObjectURL(file));
            });
            setImagePreviews(newPreviews);
            setValue('images', e.target.files); // Set the FileList to react-hook-form
        } else {
            setImagePreviews([]);
            setValue('images', {} as FileList); // Clear the value if no files selected
        }
    };

    const onSubmit = async (data: PromptFormData) => {
        const sessionWithRole = session as Session | null;
        if (sessionWithRole?.user?.role !== 'AI Expert') {
            toast.error('Only AI Experts can publish prompts.');
            return;
        }

        const validation = validatePromptData(data);
        if (!validation.isValid) {
            validation.errors.forEach(error => toast.error(error));
            return;
        }

        setIsUploadingImages(true);
        let uploadedImageUrls: string[] = [];

        try {
            // Upload images to Cloudinary
            if (data.images && data.images.length > 0) {
                const formData = new FormData();
                Array.from(data.images).forEach(file => {
                    formData.append('images', file);
                });

                const uploadResponse = await fetch('/api/upload-images', {
                    method: 'POST',
                    body: formData,
                });

                if (!uploadResponse.ok) {
                    const errorData = await uploadResponse.json();
                    throw new Error(errorData.message || 'Image upload failed');
                }
                const uploadResult = await uploadResponse.json();
                uploadedImageUrls = uploadResult.urls;
            }
            setIsUploadingImages(false);

            // Prepare prompt data for API
            const promptPayload = {
                ...data,
                images: uploadedImageUrls,
                price: Number(data.price), // Ensure price is a number
                promptVersions: promptVersions.length > 0 ? promptVersions : undefined,
            };

            const response = await fetch('/api/prompts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(promptPayload),
            });

            if (response.ok) {
                toast.success('Prompt published successfully!');
                router.push('/dashboard'); // Redirect to expert dashboard
            } else {
                const errorData = await response.json();
                toast.error(errorData.message || 'Failed to publish prompt');
            }
        } catch (error: unknown) {
            console.error('Publish prompt error:', error);
            const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
            toast.error(errorMessage);
        } finally {
            setIsUploadingImages(false);
        }
    };

    if (status === 'loading') {
        return (
            <div className="flex justify-center items-center min-h-[calc(100vh-200px)]">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    if (status === 'unauthenticated') {
        // Trigger auth modal if not logged in
        if (!isAuthModalOpen) {
            setIsAuthModalOpen(true);
        }
        return (
            <div className="flex justify-center items-center min-h-[calc(100vh-200px)] text-gray-600 dark:text-gray-400">
                Please sign in to create a prompt.
                <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
            </div>
        );
    }

    const sessionWithRole = session as Session | null;
    if (sessionWithRole?.user?.role !== 'AI Expert') {
        return (
            <div className="flex justify-center items-center min-h-[calc(100vh-200px)] text-red-600 dark:text-red-400 text-center">
                <p>Access Denied: Only AI Experts can publish prompts.</p>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 lg:p-10"
            >
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-6 text-center">
                    Publish Your <span className="gradient-text">Prompt</span>
                </h1>
                <p className="text-lg text-gray-600 dark:text-gray-400 mb-8 text-center">
                    Share your expertise and monetize your high-quality AI prompts with our community.
                </p>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    {/* Title */}
                    <div>
                        <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Prompt Title <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            id="title"
                            {...register('title', {
                                required: 'Title is required',
                                maxLength: { value: 100, message: 'Title cannot exceed 100 characters' }
                            })}
                            className="input-field"
                            placeholder="e.g., Generate stunning landscape images"
                        />
                        {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>}
                    </div>

                    {/* Description */}
                    <div>
                        <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Description <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            id="description"
                            {...register('description', {
                                required: 'Description is required',
                                maxLength: { value: 500, message: 'Description cannot exceed 500 characters' }
                            })}
                            rows={4}
                            className="input-field resize-y"
                            placeholder="Provide a detailed description of what your prompt does and its benefits."
                        />
                        {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>}
                    </div>

                    {/* Prompt Text */}
                    <div>
                        <label htmlFor="promptText" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Prompt Text <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            id="promptText"
                            {...register('promptText', { required: 'Prompt text is required' })}
                            rows={8}
                            className="input-field font-mono resize-y"
                            placeholder="Paste your full prompt text here. Be precise and clear."
                        />
                        {errors.promptText && <p className="mt-1 text-sm text-red-600">{errors.promptText.message}</p>}
                    </div>

                    {/* Category */}
                    <div>
                        <label htmlFor="category" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Category <span className="text-red-500">*</span>
                        </label>
                        <select
                            id="category"
                            {...register('category', { required: 'Category is required' })}
                            className="input-field"
                        >
                            <option value="">Select a category</option>
                            {CATEGORIES.map((category) => (
                                <option key={category} value={category}>
                                    {category.charAt(0).toUpperCase() + category.slice(1).replace('-', ' ')}
                                </option>
                            ))}
                        </select>
                        {errors.category && <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>}
                    </div>

                    {/* Price */}
                    <div>
                        <label htmlFor="price" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Price ($)
                        </label>
                        <input
                            type="number"
                            id="price"
                            {...register('price', {
                                min: { value: 0, message: 'Price cannot be negative' },
                                max: { value: 10, message: 'Price cannot exceed $10' },
                                valueAsNumber: true // Convert to number
                            })}
                            className="input-field w-32"
                            placeholder="0.00"
                            step="0.01"
                        />
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            Set to 0 for a free prompt. Premium prompts are typically $1 - $10.
                        </p>
                        {errors.price && <p className="mt-1 text-sm text-red-600">{errors.price.message}</p>}
                    </div>

                    {/* Target AI Models */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Target AI Models <span className="text-red-500">*</span>
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {AI_MODELS.map((model) => (
                                <label key={model} className="flex items-center space-x-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        value={model}
                                        {...register('targetModels', {
                                            validate: (value) => value.length > 0 || 'At least one AI model must be selected'
                                        })}
                                        className="form-checkbox h-5 w-5 text-primary-600 rounded focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600"
                                    />
                                    <span className="text-gray-800 dark:text-gray-200">{model}</span>
                                </label>
                            ))}
                        </div>
                        {errors.targetModels && <p className="mt-1 text-sm text-red-600">{errors.targetModels.message}</p>}
                    </div>

                    {/* Output Example Images */}
                    <div>
                        <label htmlFor="images" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Output Example Images (Max 3)
                        </label>
                        <input
                            type="file"
                            id="images"
                            accept="image/*"
                            multiple
                            {...register('images')} // Register without validation for file input
                            onChange={handleImageChange}
                            className="block w-full text-sm text-gray-900 dark:text-gray-100
                file:mr-4 file:py-2 file:px-4
                file:rounded-full file:border-0
                file:text-sm file:font-semibold
                file:bg-primary-50 file:text-primary-700
                hover:file:bg-primary-100 dark:file:bg-gray-700 dark:file:text-gray-200 dark:hover:file:bg-gray-600"
                        />
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            Upload up to 3 images demonstrating the output of your prompt.
                        </p>
                        {imagePreviews.length > 0 && (
                            <div className="mt-4 flex flex-wrap gap-3">
                                {imagePreviews.map((src, index) => (
                                    <div key={index} className="relative w-32 h-24 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                                        <Image src={src} alt={`Preview ${index + 1}`} fill className="object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                // Remove preview and corresponding file
                                                const newPreviews = imagePreviews.filter((_, i) => i !== index);
                                                setImagePreviews(newPreviews);
                                                const dataTransfer = new DataTransfer();
                                                Array.from(watchedImages || []).forEach((file, i) => {
                                                    if (i !== index) {
                                                        dataTransfer.items.add(file);
                                                    }
                                                });
                                                setValue('images', dataTransfer.files);
                                            }}
                                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                                        >
                                            <XCircle className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Prompt Versions */}
                    <CreatePromptVersions
                        generalPromptContent={watchedPromptText || ''}
                        generalPrice={watchedPrice || 0}
                        onVersionsChange={setPromptVersions}
                    />

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={isSubmitting || isUploadingImages}
                        className="btn-primary w-full py-3 text-lg flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isSubmitting || isUploadingImages ? (
                            <>
                                <LoadingSpinner size="sm" className="mr-2" />
                                {isUploadingImages ? 'Uploading Images...' : 'Publishing Prompt...'}
                            </>
                        ) : (
                            <>
                                <PlusCircle className="w-5 h-5" />
                                <span>Publish Prompt</span>
                            </>
                        )}
                    </button>
                </form>
            </motion.div>
            <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
        </div>
    );
}
