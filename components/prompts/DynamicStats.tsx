'use client';

import { useState, useEffect } from 'react';
import { Eye, MessageSquare } from 'lucide-react';

interface DynamicStatsProps {
    initialViews: number;
    initialCommentCount: number;
    promptId: string;
}

export function DynamicStats({ initialViews, initialCommentCount, promptId }: DynamicStatsProps) {
    const [commentCount, setCommentCount] = useState(initialCommentCount);

    // Listen for comment count changes
    useEffect(() => {
        const handleCommentCountChange = (event: CustomEvent) => {
            if (event.detail.promptId === promptId) {
                setCommentCount(event.detail.count);
            }
        };

        window.addEventListener('commentCountChanged', handleCommentCountChange as EventListener);

        return () => {
            window.removeEventListener('commentCountChanged', handleCommentCountChange as EventListener);
        };
    }, [promptId]);

    return (
        <div className="flex items-center space-x-4 text-gray-600 dark:text-gray-400 mb-6">
            <div className="flex items-center space-x-1">
                <Eye className="w-5 h-5" />
                <span>{initialViews} Views</span>
            </div>
            <div className="flex items-center space-x-1">
                <MessageSquare className="w-5 h-5" />
                <span>{commentCount} Comments</span>
            </div>
        </div>
    );
}
