import mongoose, { Document, Schema } from 'mongoose';

/**
 * Subscription interface extending Mongoose Document
 */
export interface ISubscription extends Document {
    userId: mongoose.Types.ObjectId;
    plan: string;
    startDate: Date;
    endDate: Date;
    status: 'active' | 'cancelled' | 'expired';
    promptsUsed: number;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Subscription schema definition
 */
const SubscriptionSchema: Schema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    plan: {
        type: String,
        required: true,
        default: 'premium'
    },
    startDate: {
        type: Date,
        required: true,
        default: Date.now
    },
    endDate: {
        type: Date,
        required: true
    },
    status: {
        type: String,
        enum: ['active', 'cancelled', 'expired'],
        default: 'active'
    },
    promptsUsed: {
        type: Number,
        default: 0,
        min: 0,
        max: 140
    }
}, {
    timestamps: true
});

// Create indexes for optimized queries
SubscriptionSchema.index({ userId: 1, status: 1 });
SubscriptionSchema.index({ endDate: 1 });

export default mongoose.models.Subscription || mongoose.model<ISubscription>('Subscription', SubscriptionSchema);
