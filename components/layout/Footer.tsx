import Link from 'next/link';
import { Github, Twitter, Linkedin, Mail } from 'lucide-react';

/**
 * Footer component with links and social media
 */
export function Footer() {
    return (
        <footer className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    {/* Company Info */}
                    <div className="col-span-1 md:col-span-2">
                        <Link href="/" className="flex items-center space-x-2 mb-4">
                            <div className="w-8 h-8 bg-gradient-to-r from-primary-600 to-purple-600 rounded-lg flex items-center justify-center">
                                <span className="text-white font-bold text-sm">AI</span>
                            </div>
                            <span className="font-bold text-xl gradient-text">PromptMarket</span>
                        </Link>
                        <p className="text-gray-600 dark:text-gray-400 mb-4 max-w-md">
                            The ultimate marketplace for high-quality AI prompts. Connect with expert prompt engineers
                            and unlock the full potential of AI models.
                        </p>
                        <div className="flex space-x-4">
                            <a href="#" className="text-gray-400 hover:text-primary-600 transition-colors">
                                <Twitter className="w-5 h-5" />
                            </a>
                            <a href="#" className="text-gray-400 hover:text-primary-600 transition-colors">
                                <Github className="w-5 h-5" />
                            </a>
                            <a href="#" className="text-gray-400 hover:text-primary-600 transition-colors">
                                <Linkedin className="w-5 h-5" />
                            </a>
                            <a href="#" className="text-gray-400 hover:text-primary-600 transition-colors">
                                <Mail className="w-5 h-5" />
                            </a>
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Platform</h3>
                        <ul className="space-y-2">
                            <li>
                                <Link href="/prompts" className="text-gray-600 dark:text-gray-400 hover:text-primary-600 transition-colors">
                                    Browse Prompts
                                </Link>
                            </li>
                            <li>
                                <Link href="/experts" className="text-gray-600 dark:text-gray-400 hover:text-primary-600 transition-colors">
                                    AI Experts
                                </Link>
                            </li>
                            <li>
                                <Link href="/subscription" className="text-gray-600 dark:text-gray-400 hover:text-primary-600 transition-colors">
                                    Premium
                                </Link>
                            </li>
                            <li>
                                <Link href="/about" className="text-gray-600 dark:text-gray-400 hover:text-primary-600 transition-colors">
                                    About Us
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Support */}
                    <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Support</h3>
                        <ul className="space-y-2">
                            <li>
                                <Link href="/help" className="text-gray-600 dark:text-gray-400 hover:text-primary-600 transition-colors">
                                    Help Center
                                </Link>
                            </li>
                            <li>
                                <Link href="/contact" className="text-gray-600 dark:text-gray-400 hover:text-primary-600 transition-colors">
                                    Contact Us
                                </Link>
                            </li>
                            <li>
                                <Link href="/privacy" className="text-gray-600 dark:text-gray-400 hover:text-primary-600 transition-colors">
                                    Privacy Policy
                                </Link>
                            </li>
                            <li>
                                <Link href="/terms" className="text-gray-600 dark:text-gray-400 hover:text-primary-600 transition-colors">
                                    Terms of Service
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-center text-gray-600 dark:text-gray-400">
                        © 2025 AI Prompt Marketplace. All rights reserved.
                    </p>
                </div>
            </div>
        </footer>
    );
}
