import mongoose, { Document, Schema } from 'mongoose';

/**
 * Rating interface extending Mongoose Document
 */
export interface IRating extends Document {
    user: mongoose.Types.ObjectId;
    prompt: mongoose.Types.ObjectId;
    rating: number; // 1-5 stars
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Rating schema definition
 */
const RatingSchema: Schema = new Schema({
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'User is required']
    },
    prompt: {
        type: Schema.Types.ObjectId,
        ref: 'Prompt',
        required: [true, 'Prompt is required']
    },
    rating: {
        type: Number,
        required: [true, 'Rating is required'],
        min: [1, 'Rating must be at least 1'],
        max: [5, 'Rating cannot exceed 5'],
        validate: {
            validator: function (value: number) {
                return Number.isInteger(value);
            },
            message: 'Rating must be a whole number'
        }
    }
}, {
    timestamps: true
});

// Create compound index to ensure one rating per user per prompt
RatingSchema.index({ user: 1, prompt: 1 }, { unique: true });

// Create indexes for optimized queries
RatingSchema.index({ prompt: 1 });
RatingSchema.index({ user: 1 });
RatingSchema.index({ rating: -1 });
RatingSchema.index({ createdAt: -1 });

export default mongoose.models.Rating || mongoose.model<IRating>('Rating', RatingSchema);
