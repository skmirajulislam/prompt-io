'use client';

import { motion } from 'framer-motion';
import { TrendingUp, Users, Star, Zap } from 'lucide-react';

/**
 * Statistics section showcasing platform metrics
 */
export function StatsSection() {
    const stats = [
        {
            icon: Users,
            value: '50K+',
            label: 'Active Users',
            color: 'text-blue-600'
        },
        {
            icon: Zap,
            value: '25K+',
            label: 'Quality Prompts',
            color: 'text-purple-600'
        },
        {
            icon: Star,
            value: '4.8/5',
            label: 'Average Rating',
            color: 'text-yellow-600'
        },
        {
            icon: TrendingUp,
            value: '98%',
            label: 'Success Rate',
            color: 'text-green-600'
        }
    ];

    return (
        <section className="py-16 bg-gray-50 dark:bg-gray-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    viewport={{ once: true }}
                    className="text-center mb-12"
                >
                    <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
                        Trusted by <span className="gradient-text">Thousands</span>
                    </h2>
                    <p className="text-xl text-gray-600 dark:text-gray-400">
                        Join a thriving community of creators and innovators
                    </p>
                </motion.div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                    {stats.map((stat, index) => (
                        <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: index * 0.1 }}
                            viewport={{ once: true }}
                            className="text-center bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-lg"
                        >
                            <div className={`w-12 h-12 mx-auto mb-4 rounded-xl bg-gradient-to-r from-primary-100 to-purple-100 dark:from-primary-900 dark:to-purple-900 flex items-center justify-center`}>
                                <stat.icon className={`w-6 h-6 ${stat.color}`} />
                            </div>
                            <div className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                                {stat.value}
                            </div>
                            <div className="text-gray-600 dark:text-gray-400">
                                {stat.label}
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
