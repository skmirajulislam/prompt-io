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
    subscriptions: mongoose.Types.ObjectId[];
    avatar?: string;
    about?: string;
    expertise?: string; // For AI Experts
    techStack?: string[]; // For Normal Users
    rating?: number; // Average rating for AI Experts
    totalRatings?: number; // Number of ratings received
    isVerified?: boolean; // 4+ star verification badge
    // Premium subscription fields
    isPremium: boolean;
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
    stripeSubscriptionStatus?: 'active' | 'canceled' | 'past_due' | 'unpaid' | 'canceling';
    lastPaymentDate?: Date;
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
    subscriptions: [{
        type: Schema.Types.ObjectId,
        ref: 'Subscription'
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
    // Premium subscription fields
    isPremium: {
        type: Boolean,
        default: false
    },
    stripeCustomerId: {
        type: String,
        sparse: true
    },
    stripeSubscriptionId: {
        type: String,
        sparse: true
    },
    stripeSubscriptionStatus: {
        type: String,
        enum: ['active', 'canceled', 'past_due', 'unpaid', 'canceling'],
        default: undefined
    },
    lastPaymentDate: {
        type: Date,
        default: undefined
    }
}, {
    timestamps: true
});

// Create indexes for optimized queries (removed duplicate email index)
UserSchema.index({ role: 1 });
UserSchema.index({ createdAt: -1 });

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
