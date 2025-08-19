import mongoose, { Schema, Document } from 'mongoose';

/**
 * Purchase interface extending Mongoose Document
 */
export interface IPurchase extends Document {
    user: mongoose.Types.ObjectId;
    prompt: mongoose.Types.ObjectId;
    promptVersions: string[]; // Array of version types purchased ('general', 'zero-shot', etc.)
    totalAmount: number;
    stripePaymentIntentId?: string;
    status: 'pending' | 'completed' | 'failed' | 'refunded';
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Purchase schema definition
 */
const purchaseSchema = new Schema<IPurchase>({
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    prompt: {
        type: Schema.Types.ObjectId,
        ref: 'Prompt',
        required: true,
    },
    promptVersions: [{
        type: String,
        enum: ['general', 'zero-shot', 'few-shot', 'chain-of-thought', 'json'],
        required: true,
    }],
    totalAmount: {
        type: Number,
        required: true,
        min: 0,
    },
    stripePaymentIntentId: {
        type: String,
        sparse: true,
    },
    status: {
        type: String,
        enum: ['pending', 'completed', 'failed', 'refunded'],
        default: 'pending',
    },
}, {
    timestamps: true,
});

// Indexes for better performance
purchaseSchema.index({ user: 1, prompt: 1 });
purchaseSchema.index({ user: 1 });
purchaseSchema.index({ prompt: 1 });
purchaseSchema.index({ createdAt: -1 });

export default mongoose.models.Purchase || mongoose.model<IPurchase>('Purchase', purchaseSchema);
