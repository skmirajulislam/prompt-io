'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { MessageSquare, CheckCircle, XCircle, Send, Edit, Trash2, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthModal } from '@/components/auth/AuthModal';
import Image from 'next/image';
import Link from 'next/link';

interface Comment {
    _id: string;
    author: {
        _id: string;
        name: string;
        avatar?: string;
        role?: string;
        rating?: number; // User's rating for this prompt
    };
    text: string;
    worksCount: number;
    notWorksCount: number;
    createdAt: string;
    userVote?: 'works' | 'notWorks' | null;
}

interface CommentSectionProps {
    promptId: string;
    initialComments: Comment[];
    onCommentCountChange?: (count: number) => void;
}

interface CommentFormData {
    text: string;
}

/**
 * Comment section component for prompt detail page
 */
export function CommentSection({ promptId, initialComments, onCommentCountChange }: CommentSectionProps) {
    const { data: session } = useSession();
    const [comments, setComments] = useState<Comment[]>(initialComments);
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
    const [editingText, setEditingText] = useState('');
    const [ratingsLoaded, setRatingsLoaded] = useState(false);
    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<CommentFormData>();

    // Function to refresh comments from server
    const refreshComments = async () => {
        try {
            const response = await fetch(`/api/prompts/${promptId}/comments`);
            if (response.ok) {
                const freshComments = await response.json();
                setComments(freshComments);
            }
        } catch (error) {
            console.error('Error refreshing comments:', error);
        }
    };

    // Fetch user vote status for each comment
    const fetchUserVoteStatus = useCallback(async () => {
        const sessionUser = session?.user as { id?: string } | undefined;
        if (!sessionUser?.id) return;

        for (const comment of comments) {
            try {
                const response = await fetch(`/api/comments/${comment._id}/vote`);
                if (response.ok) {
                    const voteData = await response.json();
                    setComments(prev => prev.map(c =>
                        c._id === comment._id
                            ? { ...c, userVote: voteData.userVote }
                            : c
                    ));
                }
            } catch (error) {
                console.error('Error fetching vote status:', error);
            }
        }
    }, [session?.user, comments]);

    // Fetch all comment authors' ratings in a single request
    const fetchCommentAuthorsRatings = useCallback(async () => {
        if (comments.length === 0 || ratingsLoaded) return;

        try {
            const userIds = comments.map(comment => comment.author._id);
            const response = await fetch(`/api/prompts/${promptId}/ratings/bulk`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userIds })
            });

            if (response.ok) {
                const { ratings } = await response.json();
                setComments(prev => prev.map(comment => ({
                    ...comment,
                    author: {
                        ...comment.author,
                        rating: ratings[comment.author._id] || null
                    }
                })));
                setRatingsLoaded(true);
            }
        } catch (error) {
            console.error('Error fetching authors ratings:', error);
        }
    }, [comments, promptId, ratingsLoaded]);

    // Only fetch vote status when user logs in
    useEffect(() => {
        if (session?.user && comments.length > 0) {
            fetchUserVoteStatus();
        }
    }, [fetchUserVoteStatus, session?.user, comments.length]);

    // Fetch ratings only once when comments are available
    useEffect(() => {
        if (comments.length > 0 && !ratingsLoaded) {
            fetchCommentAuthorsRatings();
        }
    }, [comments.length, ratingsLoaded, fetchCommentAuthorsRatings]);

    // Make refreshComments available globally for the rating component
    if (typeof window !== 'undefined') {
        (window as { refreshComments?: () => Promise<void> }).refreshComments = refreshComments;
    }

    const handleCommentSubmit = async (data: CommentFormData) => {
        if (!session) {
            setIsAuthModalOpen(true);
            return;
        }

        try {
            const response = await fetch(`/api/prompts/${promptId}/comments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: data.text }),
            });

            if (response.ok) {
                const newComment = await response.json();
                const newComments = [newComment, ...comments];
                setComments(newComments);
                onCommentCountChange?.(newComments.length);

                // Reset ratings to trigger re-fetch for new comment
                setRatingsLoaded(false);

                // Dispatch custom event for real-time updates
                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('commentCountChanged', {
                        detail: { promptId, count: newComments.length }
                    }));
                }

                toast.success('Comment posted!');
                reset();
            } else {
                const errorData = await response.json();
                toast.error(errorData.message || 'Failed to post comment');
            }
        } catch (error) {
            console.error('Error posting comment:', error);
            toast.error('An unexpected error occurred');
        }
    };

    const handleVote = async (commentId: string, type: 'works' | 'notWorks') => {
        if (!session) {
            setIsAuthModalOpen(true);
            return;
        }

        try {
            const response = await fetch(`/api/comments/${commentId}/vote`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type }),
            });

            if (response.ok) {
                const updatedComment = await response.json();
                setComments(prev => prev.map(comment =>
                    comment._id === commentId ? updatedComment : comment
                ));
                toast.success('Vote recorded!');
            } else {
                const errorData = await response.json();
                toast.error(errorData.message || 'Failed to record vote');
            }
        } catch (error) {
            console.error('Error voting on comment:', error);
            toast.error('An unexpected error occurred');
        }
    };

    const handleEditClick = (comment: Comment) => {
        setEditingCommentId(comment._id);
        setEditingText(comment.text);
    };

    const handleEditSubmit = async (commentId: string) => {
        if (!editingText.trim()) {
            toast.error('Comment cannot be empty');
            return;
        }

        try {
            const response = await fetch(`/api/comments/${commentId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: editingText }),
            });

            if (response.ok) {
                const updatedComment = await response.json();
                setComments(prev => prev.map(comment =>
                    comment._id === commentId ? updatedComment : comment
                ));
                setEditingCommentId(null);
                setEditingText('');
                toast.success('Comment updated!');
            } else {
                const errorData = await response.json();
                toast.error(errorData.message || 'Failed to update comment');
            }
        } catch (error) {
            console.error('Error updating comment:', error);
            toast.error('An unexpected error occurred');
        }
    };

    const handleCancelEdit = () => {
        setEditingCommentId(null);
        setEditingText('');
    };

    const handleDeleteComment = async (commentId: string) => {
        if (!session) {
            return;
        }

        if (!confirm('Are you sure you want to delete this comment?')) {
            return;
        }

        try {
            const response = await fetch(`/api/comments/${commentId}`, {
                method: 'DELETE',
            });

            if (response.ok) {
                const newComments = comments.filter(comment => comment._id !== commentId);
                setComments(newComments);
                onCommentCountChange?.(newComments.length);

                // Dispatch custom event for real-time updates
                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('commentCountChanged', {
                        detail: { promptId, count: newComments.length }
                    }));
                }

                toast.success('Comment deleted!');
            } else {
                const errorData = await response.json();
                toast.error(errorData.message || 'Failed to delete comment');
            }
        } catch (error) {
            console.error('Error deleting comment:', error);
            toast.error('An unexpected error occurred');
        }
    };

    const commentVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 },
        exit: { opacity: 0, x: -20 }
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center space-x-3">
                <MessageSquare className="w-7 h-7 text-primary-600" />
                <span>Comments ({(comments || []).length})</span>
            </h3>

            {/* Comment Input Form */}
            <form onSubmit={handleSubmit(handleCommentSubmit)} className="mb-8">
                <textarea
                    {...register('text', {
                        required: 'Comment cannot be empty',
                        maxLength: { value: 500, message: 'Comment cannot exceed 500 characters' }
                    })}
                    rows={4}
                    placeholder={session ? "Share your thoughts on this prompt..." : "Sign in to post a comment..."}
                    className="input-field mb-2 resize-y"
                    disabled={!session || isSubmitting}
                />
                {errors.text && (
                    <p className="text-red-600 text-sm mb-2">{errors.text.message}</p>
                )}
                <button
                    type="submit"
                    className="btn-primary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={!session || isSubmitting}
                >
                    {isSubmitting ? 'Posting...' : 'Post Comment'}
                    <Send className="w-4 h-4" />
                </button>
            </form>

            {/* Comments List */}
            <AnimatePresence mode="popLayout">
                {(comments || []).length === 0 ? (
                    <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                        No comments yet. Be the first to share your feedback!
                    </p>
                ) : (
                    <motion.div layout>
                        {(comments || []).map((comment) => (
                            <motion.div
                                key={comment._id}
                                variants={commentVariants}
                                initial="hidden"
                                animate="visible"
                                exit="exit"
                                transition={{ duration: 0.3 }}
                                className="border-b border-gray-200 dark:border-gray-700 py-6 last:border-b-0"
                            >
                                <div className="flex items-start justify-between mb-3">
                                    <div className="flex items-center">
                                        <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-300 font-semibold mr-3">
                                            {comment.author.avatar ? (
                                                <Image src={comment.author.avatar} alt={comment.author.name} width={40} height={40} className="rounded-full object-cover" />
                                            ) : (
                                                comment.author.name?.charAt(0).toUpperCase()
                                            )}
                                        </div>
                                        <div>
                                            <Link href={`/users/${comment.author._id}`} className="font-semibold text-gray-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                                                {comment.author.name}
                                                {comment.author.role === 'AI Expert' && (
                                                    <span className="ml-1 text-yellow-500">👑</span>
                                                )}
                                            </Link>
                                            <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                                                <span>
                                                    {new Date(comment.createdAt).toLocaleDateString('en-US', {
                                                        year: 'numeric',
                                                        month: '2-digit',
                                                        day: '2-digit'
                                                    })}
                                                </span>
                                                {comment.author.rating && (
                                                    <div className="flex items-center space-x-1">
                                                        <Star className="w-3 h-3 text-yellow-400 fill-current" />
                                                        <span className="font-medium">{comment.author.rating}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Edit/Delete buttons - only show for comment author */}
                                    {(session as { user?: { id?: string } })?.user?.id === comment.author._id && (
                                        <div className="flex items-center space-x-2">
                                            <button
                                                onClick={() => handleEditClick(comment)}
                                                className="text-gray-400 hover:text-blue-600 transition-colors"
                                                title="Edit comment"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteComment(comment._id)}
                                                className="text-gray-400 hover:text-red-600 transition-colors"
                                                title="Delete comment"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Comment Content */}
                                {editingCommentId === comment._id ? (
                                    <div className="mb-4">
                                        <textarea
                                            value={editingText}
                                            onChange={(e) => setEditingText(e.target.value)}
                                            className="input-field mb-2 resize-y"
                                            rows={3}
                                        />
                                        <div className="flex space-x-2">
                                            <button
                                                onClick={() => handleEditSubmit(comment._id)}
                                                className="btn-primary text-sm"
                                            >
                                                Save
                                            </button>
                                            <button
                                                onClick={handleCancelEdit}
                                                className="btn-secondary text-sm"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4"
                                        dangerouslySetInnerHTML={{
                                            __html: comment.text
                                                .replace(/&lt;/g, '<')
                                                .replace(/&gt;/g, '>')
                                                .replace(/&amp;/g, '&')
                                                .replace(/&#x27;/g, "'")
                                                .replace(/&quot;/g, '"')
                                        }}
                                    />
                                )}

                                {/* Vote Buttons */}
                                <div className="flex space-x-4">
                                    <button
                                        onClick={() => handleVote(comment._id, 'works')}
                                        className={`flex items-center space-x-1 transition-colors disabled:opacity-50 ${comment.userVote === 'works'
                                            ? 'text-pink-600 hover:text-pink-700 dark:text-pink-400 dark:hover:text-pink-300'
                                            : 'text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300'
                                            }`}
                                        disabled={!session}
                                    >
                                        <CheckCircle className="w-5 h-5" />
                                        <span>Works ({comment.worksCount})</span>
                                    </button>
                                    <button
                                        onClick={() => handleVote(comment._id, 'notWorks')}
                                        className={`flex items-center space-x-1 transition-colors disabled:opacity-50 ${comment.userVote === 'notWorks'
                                            ? 'text-pink-600 hover:text-pink-700 dark:text-pink-400 dark:hover:text-pink-300'
                                            : 'text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300'
                                            }`}
                                        disabled={!session}
                                    >
                                        <XCircle className="w-5 h-5" />
                                        <span>Doesn&apos;t Work ({comment.notWorksCount})</span>
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>

            <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
        </div>
    );
}
