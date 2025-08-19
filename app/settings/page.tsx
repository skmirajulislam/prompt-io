'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
    User,
    Mail,
    Lock,
    Trash2,
    Save,
    Eye,
    EyeOff,
    FileText,
    AlertTriangle,
    Star
} from 'lucide-react';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

interface UserProfile {
    name: string;
    email: string;
    about: string;
    expertise?: string; // For AI Experts
    techStack?: string[]; // For Normal Users
}

interface PasswordForm {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}

interface UserPrompt {
    _id: string;
    title: string;
    description: string;
    price: number;
    createdAt: string;
    likes: number;
    downloads: number;
}

/**
 * User settings page for profile management
 */
export default function SettingsPage() {
    const { data: session, status, update } = useSession();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState('profile');
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [userPrompts, setUserPrompts] = useState<UserPrompt[]>([]);
    const [isLoadingPrompts, setIsLoadingPrompts] = useState(false);
    const [isDeletingAccount, setIsDeletingAccount] = useState(false);
    const [userData, setUserData] = useState<{
        role?: string;
        rating?: number;
        totalRatings?: number;
        isVerified?: boolean;
    }>({});

    const {
        register: registerProfile,
        handleSubmit: handleSubmitProfile,
        formState: { errors: profileErrors, isSubmitting: isSubmittingProfile },
        setValue: setProfileValue
    } = useForm<UserProfile>();

    const {
        register: registerPassword,
        handleSubmit: handleSubmitPassword,
        formState: { errors: passwordErrors, isSubmitting: isSubmittingPassword },
        watch: watchPassword,
        reset: resetPassword
    } = useForm<PasswordForm>();

    // Redirect if not authenticated
    useEffect(() => {
        if (status === 'unauthenticated') {
            router.push('/');
        }
    }, [status, router]);

    // Load user profile data
    useEffect(() => {
        const fetchUserProfile = async () => {
            if (session?.user) {
                try {
                    const response = await fetch('/api/user/profile');
                    if (response.ok) {
                        const data = await response.json();
                        const user = data.user;

                        setProfileValue('name', user.name || '');
                        setProfileValue('email', user.email || '');
                        setProfileValue('about', user.about || '');
                        setProfileValue('expertise', user.expertise || '');
                        setProfileValue('techStack', user.techStack || '');

                        // Set additional user data for verification badge
                        setUserData({
                            role: user.role,
                            rating: user.rating,
                            totalRatings: user.totalRatings,
                            isVerified: user.isVerified
                        });
                    } else {
                        // Fallback to session data if API fails
                        setProfileValue('name', session.user.name || '');
                        setProfileValue('email', session.user.email || '');
                    }
                } catch (error) {
                    console.error('Failed to fetch user profile:', error);
                    // Fallback to session data
                    setProfileValue('name', session.user.name || '');
                    setProfileValue('email', session.user.email || '');
                }
            }
        };

        fetchUserProfile();
    }, [session, setProfileValue]);

    const fetchUserPrompts = useCallback(async () => {
        if (!session?.user) return;

        setIsLoadingPrompts(true);
        try {
            const response = await fetch(`/api/prompts/user/${(session.user as { id: string }).id}`);
            if (response.ok) {
                const data = await response.json();
                setUserPrompts(data.prompts || []);
            } else {
                toast.error('Failed to load your prompts');
            }
        } catch (error) {
            console.error('Error fetching user prompts:', error);
            toast.error('Failed to load prompts');
        } finally {
            setIsLoadingPrompts(false);
        }
    }, [session?.user]);

    // Load user prompts when prompts tab is active
    useEffect(() => {
        if (activeTab === 'prompts' && session?.user) {
            fetchUserPrompts();
        }
    }, [activeTab, session, fetchUserPrompts]);

    const onSubmitProfile = async (data: UserProfile) => {
        try {
            const response = await fetch('/api/user/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });

            if (response.ok) {
                toast.success('Profile updated successfully!');
                // Update the session
                await update({ name: data.name });
            } else {
                const errorData = await response.json();
                toast.error(errorData.message || 'Failed to update profile');
            }
        } catch (error) {
            console.error('Profile update error:', error);
            toast.error('An error occurred while updating your profile');
        }
    };

    const onSubmitPassword = async (data: PasswordForm) => {
        if (data.newPassword !== data.confirmPassword) {
            toast.error('New passwords do not match');
            return;
        }

        try {
            const response = await fetch('/api/user/password', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    currentPassword: data.currentPassword,
                    newPassword: data.newPassword
                }),
            });

            if (response.ok) {
                toast.success('Password updated successfully!');
                resetPassword();
            } else {
                const errorData = await response.json();
                toast.error(errorData.message || 'Failed to update password');
            }
        } catch (error) {
            console.error('Password update error:', error);
            toast.error('An error occurred while updating your password');
        }
    };

    const handleDeletePrompt = async (promptId: string, promptTitle: string) => {
        if (!confirm(`Are you sure you want to delete "${promptTitle}"? This action cannot be undone and will also remove all related data (purchases, analytics, etc.).`)) {
            return;
        }

        try {
            const response = await fetch(`/api/prompts/${promptId}`, {
                method: 'DELETE',
            });

            if (response.ok) {
                toast.success('Prompt deleted successfully');
                setUserPrompts(prev => prev.filter(p => p._id !== promptId));
            } else {
                const errorData = await response.json();
                toast.error(errorData.message || 'Failed to delete prompt');
            }
        } catch (error) {
            console.error('Delete prompt error:', error);
            toast.error('An error occurred while deleting the prompt');
        }
    };

    const handleDeleteAccount = async () => {
        const confirmText = 'DELETE MY ACCOUNT';
        const userInput = prompt(
            `⚠️ WARNING: This will permanently delete your account and ALL associated data including prompts, purchases, and analytics.\n\nThis action cannot be undone!\n\nType "${confirmText}" to confirm:`
        );

        if (userInput !== confirmText) {
            toast.error('Account deletion cancelled');
            return;
        }

        setIsDeletingAccount(true);
        try {
            const response = await fetch('/api/user/delete', {
                method: 'DELETE',
            });

            if (response.ok) {
                toast.success('Account deleted successfully');
                router.push('/');
            } else {
                const errorData = await response.json();
                toast.error(errorData.message || 'Failed to delete account');
            }
        } catch (error) {
            console.error('Delete account error:', error);
            toast.error('An error occurred while deleting your account');
        } finally {
            setIsDeletingAccount(false);
        }
    };

    if (status === 'loading') {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    if (!session) {
        return null;
    }

    const sessionUser = session.user as { id: string; name?: string | null; email?: string | null; image?: string | null; role?: string };

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Account Settings</h1>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                    Manage your account settings and preferences
                </p>
            </div>

            {/* Tab Navigation */}
            <div className="border-b border-gray-200 dark:border-gray-700 mb-8">
                <nav className="-mb-px flex space-x-8">
                    {[
                        { id: 'profile', label: 'Profile', icon: User },
                        { id: 'security', label: 'Security', icon: Lock },
                        ...(sessionUser?.role === 'AI Expert' ? [{ id: 'prompts', label: 'My Prompts', icon: FileText }] : []),
                        { id: 'danger', label: 'Danger Zone', icon: AlertTriangle }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${activeTab === tab.id
                                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                                }`}
                        >
                            <tab.icon className="w-4 h-4" />
                            <span>{tab.label}</span>
                        </button>
                    ))}
                </nav>
            </div>

            {/* Tab Content */}
            <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
            >
                {/* Profile Tab */}
                {activeTab === 'profile' && (
                    <div className="max-w-2xl">
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
                                Profile Information
                            </h2>

                            {/* AI Expert Verification Badge */}
                            {userData.role === 'ai_expert' && (
                                <div className="mb-6 p-4 bg-gradient-to-r from-yellow-50 to-amber-50 dark:from-yellow-900/20 dark:to-amber-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                                    <div className="flex items-center space-x-3">
                                        <div className="flex items-center space-x-1">
                                            {[...Array(5)].map((_, i) => (
                                                <Star
                                                    key={i}
                                                    className={`w-5 h-5 ${i < Math.floor(userData.rating || 0)
                                                            ? 'text-yellow-500 fill-current'
                                                            : 'text-gray-300'
                                                        }`}
                                                />
                                            ))}
                                            <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">
                                                {userData.rating?.toFixed(1) || '0.0'} ({userData.totalRatings || 0} reviews)
                                            </span>
                                        </div>
                                        {userData.isVerified && (userData.rating || 0) >= 4.0 && (
                                            <div className="flex items-center space-x-2 px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded-full text-sm font-medium">
                                                <Star className="w-4 h-4 text-green-600 fill-current" />
                                                <span>Verified AI Expert</span>
                                            </div>
                                        )}
                                    </div>
                                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                                        {userData.isVerified && (userData.rating || 0) >= 4.0
                                            ? 'You are a verified AI expert with 4+ stars. You can view all prompts for free!'
                                            : 'Achieve 4+ stars to become a verified AI expert and access all prompts for free.'
                                        }
                                    </p>
                                </div>
                            )}

                            <form onSubmit={handleSubmitProfile(onSubmitProfile)} className="space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Full Name
                                    </label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <input
                                            type="text"
                                            {...registerProfile('name', { required: 'Name is required' })}
                                            className="pl-10 input-field"
                                            placeholder="Enter your full name"
                                        />
                                    </div>
                                    {profileErrors.name && (
                                        <p className="mt-1 text-sm text-red-600">{profileErrors.name.message}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Email Address
                                    </label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <input
                                            type="email"
                                            {...registerProfile('email', {
                                                required: 'Email is required',
                                                pattern: {
                                                    value: /^\S+@\S+$/i,
                                                    message: 'Please enter a valid email address'
                                                }
                                            })}
                                            className="pl-10 input-field"
                                            placeholder="Enter your email address"
                                        />
                                    </div>
                                    {profileErrors.email && (
                                        <p className="mt-1 text-sm text-red-600">{profileErrors.email.message}</p>
                                    )}
                                </div>

                                {/* About Section */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        About
                                    </label>
                                    <textarea
                                        {...registerProfile('about')}
                                        rows={4}
                                        className="input-field resize-none"
                                        placeholder="Tell us about yourself, your background, and what makes you unique..."
                                    />
                                    {profileErrors.about && (
                                        <p className="mt-1 text-sm text-red-600">{profileErrors.about.message}</p>
                                    )}
                                </div>

                                {/* AI Expert Fields - Only show if user is an AI Expert */}
                                {userData.role === 'ai_expert' && (
                                    <>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                Expertise Areas
                                            </label>
                                            <textarea
                                                {...registerProfile('expertise')}
                                                rows={3}
                                                className="input-field resize-none"
                                                placeholder="List your areas of expertise (e.g., Machine Learning, Natural Language Processing, Computer Vision...)"
                                            />
                                            {profileErrors.expertise && (
                                                <p className="mt-1 text-sm text-red-600">{profileErrors.expertise.message}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                Tech Stack
                                            </label>
                                            <textarea
                                                {...registerProfile('techStack')}
                                                rows={3}
                                                className="input-field resize-none"
                                                placeholder="List your technical skills and tools (e.g., Python, TensorFlow, PyTorch, OpenAI API...)"
                                            />
                                            {profileErrors.techStack && (
                                                <p className="mt-1 text-sm text-red-600">{profileErrors.techStack.message}</p>
                                            )}
                                        </div>
                                    </>
                                )}

                                <button
                                    type="submit"
                                    disabled={isSubmittingProfile}
                                    className="flex items-center space-x-2 btn-primary"
                                >
                                    {isSubmittingProfile ? (
                                        <LoadingSpinner size="sm" />
                                    ) : (
                                        <Save className="w-4 h-4" />
                                    )}
                                    <span>{isSubmittingProfile ? 'Saving...' : 'Save Changes'}</span>
                                </button>
                            </form>
                        </div>
                    </div>
                )}

                {/* Security Tab */}
                {activeTab === 'security' && (
                    <div className="max-w-2xl">
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
                                Change Password
                            </h2>

                            <form onSubmit={handleSubmitPassword(onSubmitPassword)} className="space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Current Password
                                    </label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <input
                                            type={showCurrentPassword ? 'text' : 'password'}
                                            {...registerPassword('currentPassword', { required: 'Current password is required' })}
                                            className="pl-10 pr-10 input-field"
                                            placeholder="Enter current password"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                    {passwordErrors.currentPassword && (
                                        <p className="mt-1 text-sm text-red-600">{passwordErrors.currentPassword.message}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        New Password
                                    </label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <input
                                            type={showNewPassword ? 'text' : 'password'}
                                            {...registerPassword('newPassword', {
                                                required: 'New password is required',
                                                minLength: {
                                                    value: 6,
                                                    message: 'Password must be at least 6 characters'
                                                }
                                            })}
                                            className="pl-10 pr-10 input-field"
                                            placeholder="Enter new password"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowNewPassword(!showNewPassword)}
                                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                    {passwordErrors.newPassword && (
                                        <p className="mt-1 text-sm text-red-600">{passwordErrors.newPassword.message}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Confirm New Password
                                    </label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <input
                                            type={showConfirmPassword ? 'text' : 'password'}
                                            {...registerPassword('confirmPassword', {
                                                required: 'Please confirm your new password',
                                                validate: (value) => value === watchPassword('newPassword') || 'Passwords do not match'
                                            })}
                                            className="pl-10 pr-10 input-field"
                                            placeholder="Confirm new password"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                    {passwordErrors.confirmPassword && (
                                        <p className="mt-1 text-sm text-red-600">{passwordErrors.confirmPassword.message}</p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={isSubmittingPassword}
                                    className="flex items-center space-x-2 btn-primary"
                                >
                                    {isSubmittingPassword ? (
                                        <LoadingSpinner size="sm" />
                                    ) : (
                                        <Save className="w-4 h-4" />
                                    )}
                                    <span>{isSubmittingPassword ? 'Updating...' : 'Update Password'}</span>
                                </button>
                            </form>
                        </div>
                    </div>
                )}

                {/* My Prompts Tab (Only for AI Experts) */}
                {activeTab === 'prompts' && sessionUser?.role === 'AI Expert' && (
                    <div>
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
                                My Published Prompts
                            </h2>

                            {isLoadingPrompts ? (
                                <div className="text-center py-8">
                                    <LoadingSpinner size="lg" />
                                </div>
                            ) : userPrompts.length === 0 ? (
                                <div className="text-center py-8">
                                    <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                    <p className="text-gray-600 dark:text-gray-400">
                                        You haven&apos;t published any prompts yet.
                                    </p>
                                    <button
                                        onClick={() => router.push('/create-prompt')}
                                        className="mt-4 btn-primary"
                                    >
                                        Create Your First Prompt
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {userPrompts.map((prompt) => (
                                        <div
                                            key={prompt._id}
                                            className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow"
                                        >
                                            <div className="flex justify-between items-start">
                                                <div className="flex-1">
                                                    <h3 className="font-semibold text-gray-900 dark:text-white">
                                                        {prompt.title}
                                                    </h3>
                                                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                                        {prompt.description}
                                                    </p>
                                                    <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                                                        <span>${prompt.price}</span>
                                                        <span>{prompt.likes} likes</span>
                                                        <span>{prompt.downloads} downloads</span>
                                                        <span>
                                                            {new Date(prompt.createdAt).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => handleDeletePrompt(prompt._id, prompt.title)}
                                                    className="ml-4 p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                                    title="Delete prompt"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Danger Zone Tab */}
                {activeTab === 'danger' && (
                    <div className="max-w-2xl">
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow border-l-4 border-red-500 p-6">
                            <div className="flex items-start space-x-3">
                                <AlertTriangle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
                                <div className="flex-1">
                                    <h2 className="text-xl font-semibold text-red-600 dark:text-red-400 mb-2">
                                        Danger Zone
                                    </h2>
                                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                                        Once you delete your account, there is no going back. Please be certain.
                                    </p>

                                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
                                        <h3 className="font-medium text-red-800 dark:text-red-200 mb-2">
                                            What will be deleted:
                                        </h3>
                                        <ul className="text-sm text-red-700 dark:text-red-300 space-y-1">
                                            <li>• Your account and profile information</li>
                                            <li>• All published prompts</li>
                                            <li>• Purchase history and transactions</li>
                                            <li>• Analytics and revenue data</li>
                                            <li>• Any related subscriptions</li>
                                        </ul>
                                    </div>

                                    <button
                                        onClick={handleDeleteAccount}
                                        disabled={isDeletingAccount}
                                        className="flex items-center space-x-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                                    >
                                        {isDeletingAccount ? (
                                            <LoadingSpinner size="sm" />
                                        ) : (
                                            <Trash2 className="w-4 h-4" />
                                        )}
                                        <span>
                                            {isDeletingAccount ? 'Deleting Account...' : 'Delete My Account'}
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </motion.div>
        </div>
    );
}
