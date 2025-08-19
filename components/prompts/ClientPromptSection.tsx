'use client';

import { CommentSection } from '@/components/prompts/CommentSection';

interface Comment {
    _id: string;
    author: {
        _id: string;
        name: string;
        avatar?: string;
    };
    text: string;
    worksCount: number;
    notWorksCount: number;
    createdAt: string;
}

interface ClientPromptSectionProps {
    promptId: string;
    initialComments: Comment[];
    onCommentCountChange: (count: number) => void;
}

export function ClientPromptSection({
    promptId,
    initialComments,
    onCommentCountChange
}: ClientPromptSectionProps) {
    return (
        <CommentSection
            promptId={promptId}
            initialComments={initialComments}
            onCommentCountChange={onCommentCountChange}
        />
    );
}
