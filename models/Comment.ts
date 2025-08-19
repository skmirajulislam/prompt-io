import mongoose, { Document, Schema } from 'mongoose';

/**
 * Comment interface extending Mongoose Document
 */
export interface IComment extends Document {
    author: mongoose.Types.ObjectId;
    prompt: mongoose.Types.ObjectId;
    text: string;
    worksCount: number;
    notWorksCount: number;
    votedUsers: {
        userId: mongoose.Types.ObjectId;
        voteType: 'works' | 'notWorks';
    }[];
    createdAt: Date;
}

/**
 * Comment schema definition
 */
const CommentSchema: Schema = new Schema({
    author: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    prompt: {
        type: Schema.Types.ObjectId,
        ref: 'Prompt',
        required: true
    },
    text: {
        type: String,
        required: [true, 'Comment text is required'],
        trim: true,
        maxlength: [500, 'Comment cannot exceed 500 characters']
    },
    worksCount: {
        type: Number,
        default: 0,
        min: 0
    },
    notWorksCount: {
        type: Number,
        default: 0,
        min: 0
    },
    votedUsers: [{
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        voteType: {
            type: String,
            enum: ['works', 'notWorks'],
            required: true
        }
    }]
}, {
    timestamps: true
});

// Create indexes for optimized queries
CommentSchema.index({ prompt: 1, createdAt: -1 });
CommentSchema.index({ author: 1 });

export default mongoose.models.Comment || mongoose.model<IComment>('Comment', CommentSchema);