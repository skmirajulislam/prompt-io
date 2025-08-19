'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { User, DollarSign, FileText, MessageSquare, ShoppingCart, Heart } from 'lucide-react';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { AuthModal } from '@/components/auth/AuthModal';
import Link from 'next/link';
import Image from 'next/image';
import { toast } from 'react-toastify';

interface UserDashboardData {
    purchaseHistory?: any[]; // Replace with actual purchase type
    likedPrompts?: any[]; // Replace with actual prompt type
    monthlyIncome?: number;
    publishedPrompts?: any[]; // Replace with actual prompt type
    supportRequests?: any[]; // Replace with actual support request type
    promptStats?: {
        totalViews: number;
        totalSales: number;
        averageRating: number;
    };
}

/**
 * User Dashboard page displaying personalized content based on role
 */
export default function DashboardPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [dashboardData, setDashboardData] = useState<UserDashboardData | null>(null);
    const [loadingData, setLoadingData] = useState(true);

    useEffect(() => {
        if (status === 'unauthenticated') {
            setIsAuthModalOpen(true);
        } else if (status === 'authenticated' && session) {
            fetchDashboardData();
        }
    }, [status, session]);

    const fetchDashboardData = async () => {
        setLoadingData(true);
        try {
            const response = await fetch('/api/dashboard');
            if (response.ok) {
                const data = await response.json();
                setDashboardData(data);
            } else {
                console.error('Failed to fetch dashboard data');
                toast.error('Failed to load dashboard data.');
            }
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
            toast.error('An error occurred while loading dashboard data.');
        } finally {
            setLoadingData(false);
        }
    };

    if (status === 'loading' || loadingData) {
        return (
            <div className="flex justify-center items-center min-h-[calc(100vh-200px)]">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    if (status === 'unauthenticated') {
        return (
            <div className="flex justify-center items-center min-h-[calc(100vh-200px)] text-gray-600 dark:text-gray-400">
                Please sign in to view your dashboard.
                <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
            </div>
        );
    }

    const isAIExpert = session?.user?.role === 'AI Expert';

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 lg:p-10"
            >
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-8 text-center">
                    Welcome, <span className="gradient-text">{session?.user?.name || 'User'}</span>!
                </h1>

                {isAIExpert ? (
                    // AI Expert Dashboard
                    <div className="space-y-8">
                        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
                            AI Expert Dashboard Overview
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <div className="card p-6 flex items-center space-x-4">
                                <DollarSign className="w-10 h-10 text-green-500" />
                                <div>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Monthly Income</p>
                                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                        ${dashboardData?.monthlyIncome?.toFixed(2) || '0.00'}
                                    </p>
                                </div>
                            </div>
                            <div className="card p-6 flex items-center space-x-4">
                                <FileText className="w-10 h-10 text-blue-500" />
                                <div>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Published Prompts</p>
                                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                        {dashboardData?.publishedPrompts?.length || 0}
                                    </p>
                                </div>
                            </div>
                            <div className="card p-6 flex items-center space-x-4">
                                <MessageSquare className="w-10 h-10 text-purple-500" />
                                <div>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Support Requests</p>
                                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                        {dashboardData?.supportRequests?.length || 0}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="mt-8">
                            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                                Your Published Prompts
                            </h3>
                            {dashboardData?.publishedPrompts && dashboardData.publishedPrompts.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {dashboardData.publishedPrompts.map((prompt: any) => (
                                        <Link href={`/prompts/${prompt._id}`} key={prompt._id} className="card p-4 flex items-center space-x-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                            <div className="w-16 h-16 relative rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700 flex-shrink-0">
                                                {prompt.images && prompt.images.length > 0 && (
                                                    <Image src={prompt.images[0]} alt={prompt.title} fill className="object-cover" />
                                                )}
                                            </div>
                                            <div>
                                                <h4 className="font-semibold text-gray-900 dark:text-white line-clamp-1">{prompt.title}</h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    Views: {prompt.views} | Sales: {prompt.purchases} | Rating: {prompt.rating?.toFixed(1) || 'N/A'}
                                                </p>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-gray-600 dark:text-gray-400 text-center py-8">
                                    You haven't published any prompts yet. <Link href="/create-prompt" className="text-primary-600 hover:underline">Start creating now!</Link>
                                </p>
                            )}
                        </div>
                    </div>
                ) : (
                    // Normal User Dashboard
                    <div className="space-y-8">
                        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
                            Your Activity
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="card p-6 flex items-center space-x-4">
                                <ShoppingCart className="w-10 h-10 text-primary-500" />
                                <div>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Prompts Purchased</p>
                                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                        {dashboardData?.purchaseHistory?.length || 0}
                                    </p>
                                </div>
                            </div>
                            <div className="card p-6 flex items-center space-x-4">
                                <Heart className="w-10 h-10 text-red-500" />
                                <div>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Liked Prompts</p>
                                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                        {dashboardData?.likedPrompts?.length || 0}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="mt-8">
                            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                                Your Purchase History
                            </h3>
                            {dashboardData?.purchaseHistory && dashboardData.purchaseHistory.length > 0 ? (
                                <div className="space-y-4">
                                    {dashboardData.purchaseHistory.map((purchase: any) => (
                                        <Link href={`/prompts/${purchase.promptId}`} key={purchase.promptId} className="card p-4 flex items-center space-x-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                            <div className="w-16 h-16 relative rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700 flex-shrink-0">
                                                {purchase.promptImage && (
                                                    <Image src={purchase.promptImage} alt={purchase.promptTitle} fill className="object-cover" />
                                                )}
                                            </div>
                                            <div>
                                                <h4 className="font-semibold text-gray-900 dark:text-white line-clamp-1">{purchase.promptTitle}</h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    Purchased on: {new Date(purchase.purchaseDate).toLocaleDateString()} for ${purchase.price?.toFixed(2) || 'N/A'}
                                                </p>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-gray-600 dark:text-gray-400 text-center py-8">
                                    You haven't purchased any prompts yet. <Link href="/prompts" className="text-primary-600 hover:underline">Browse our marketplace!</Link>
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </motion.div>
            <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
        </div>
    );
}