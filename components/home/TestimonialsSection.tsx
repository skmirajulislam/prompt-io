'use client';

import { motion } from 'framer-motion';
import { Star, Quote } from 'lucide-react';

/**
 * Testimonials section with user reviews
 */
export function TestimonialsSection() {
    const testimonials = [
        {
            name: 'Sarah Chen',
            role: 'Content Creator',
            avatar: 'SC',
            rating: 5,
            text: 'This marketplace has revolutionized my content creation process. The prompts are incredibly effective and save me hours of trial and error.'
        },
        {
            name: 'Michael Rodriguez',
            role: 'Software Developer',
            avatar: 'MR',
            rating: 5,
            text: 'As a developer, finding the right prompts for code generation was always a challenge. This platform solved that problem completely.'
        },
        {
            name: 'Dr. Priya Sharma',
            role: 'Research Scientist',
            avatar: 'PS',
            rating: 5,
            text: 'The quality of academic prompts here is outstanding. It has significantly improved my research workflow and paper writing process.'
        }
    ];

    return (
        <section className="py-16 bg-white dark:bg-gray-900">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    viewport={{ once: true }}
                    className="text-center mb-12"
                >
                    <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
                        What Our <span className="gradient-text">Users Say</span>
                    </h2>
                    <p className="text-xl text-gray-600 dark:text-gray-400">
                        Real feedback from our community of creators and professionals
                    </p>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {testimonials.map((testimonial, index) => (
                        <motion.div
                            key={testimonial.name}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: index * 0.1 }}
                            viewport={{ once: true }}
                            className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-6 relative"
                        >
                            <Quote className="absolute top-4 right-4 w-8 h-8 text-primary-200 dark:text-primary-800" />

                            <div className="flex items-center mb-4">
                                <div className="w-12 h-12 bg-gradient-to-r from-primary-600 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold mr-4">
                                    {testimonial.avatar}
                                </div>
                                <div>
                                    <h4 className="font-semibold text-gray-900 dark:text-white">
                                        {testimonial.name}
                                    </h4>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        {testimonial.role}
                                    </p>
                                </div>
                            </div>

                            <div className="flex mb-4">
                                {[...Array(testimonial.rating)].map((_, i) => (
                                    <Star key={i} className="w-4 h-4 text-yellow-400 fill-current" />
                                ))}
                            </div>

                            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                                "{testimonial.text}"
                            </p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
