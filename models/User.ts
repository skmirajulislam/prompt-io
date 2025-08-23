import mongoose, { Document, Schema } from 'mongoose';

/**
 * User interface extending Mongoose Document
 */
export interface IUser extends Document {
    name: string;
    email: string;
    password?: string;
    role: 'Normal User' | 'AI Expert';
    authProvider: 'manual' | 'google' | 'github';
    purchases: mongoose.Types.ObjectId[];
    avatar?: string;
    about?: string;
    expertise?: string; // For AI Experts
    techStack?: string[]; // For Normal Users
    rating?: number; // Average rating for AI Experts
    totalRatings?: number; // Number of ratings received
    isVerified?: boolean; // 4+ star verification badge

    // Publisher subscription fields (for AI Experts who publish prompts)
    publisherPlan: 'free' | 'gold' | 'platinum' | 'gem';
    publisherSubscriptionId?: string;
    publisherSubscriptionStatus?: 'active' | 'canceled' | 'past_due' | 'unpaid';
    publisherSubscriptionStart?: Date;
    publisherSubscriptionEnd?: Date;
    monthlyPromptsPublished: number;
    monthlyPromptLimit: number;
    lastPromptCountReset?: Date;

    createdAt: Date;
    updatedAt: Date;
}

/**
 * User schema definition with validation and indexing
 */
const UserSchema: Schema = new Schema({
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
        maxlength: [50, 'Name cannot exceed 50 characters']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
    },
    password: {
        type: String,
        minlength: [6, 'Password must be at least 6 characters'],
        select: false // Don't include password in queries by default
    },
    role: {
        type: String,
        enum: ['Normal User', 'AI Expert'],
        default: 'Normal User'
    },
    authProvider: {
        type: String,
        enum: ['manual', 'google', 'github'],
        default: 'manual'
    },
    purchases: [{
        type: Schema.Types.ObjectId,
        ref: 'Prompt'
    }],
    avatar: {
        type: String,
        default: ''
    },
    about: {
        type: String,
        maxlength: [500, 'About cannot exceed 500 characters'],
        default: ''
    },
    expertise: {
        type: String,
        maxlength: [200, 'Expertise cannot exceed 200 characters'],
        default: ''
    },
    techStack: [{
        type: String,
        trim: true
    }],
    rating: {
        type: Number,
        default: 0,
        min: 0,
        max: 5
    },
    totalRatings: {
        type: Number,
        default: 0,
        min: 0
    },
    isVerified: {
        type: Boolean,
        default: false
    },

    // Publisher subscription fields (for AI Experts who publish prompts)
    publisherPlan: {
        type: String,
        enum: ['free', 'gold', 'platinum', 'gem'],
        default: 'free'
    },
    publisherSubscriptionId: {
        type: String,
        sparse: true
    },
    publisherSubscriptionStatus: {
        type: String,
        enum: ['active', 'canceled', 'past_due', 'unpaid'],
        default: undefined
    },
    publisherSubscriptionStart: {
        type: Date,
        default: undefined
    },
    publisherSubscriptionEnd: {
        type: Date,
        default: undefined
    },
    monthlyPromptsPublished: {
        type: Number,
        default: 0,
        min: 0
    },
    monthlyPromptLimit: {
        type: Number,
        default: 5, // Free tier gets 5 prompts per month
        min: 0
    },
    lastPromptCountReset: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Create indexes for optimized queries (removed duplicate email index)
UserSchema.index({ role: 1 });
UserSchema.index({ createdAt: -1 });

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
