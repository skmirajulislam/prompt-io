import mongoose, { Schema, Document } from 'mongoose';

/**
 * Prompt version interface for different prompting techniques
 */
export interface IPromptVersion {
  type: 'general' | 'zero-shot' | 'few-shot' | 'chain-of-thought' | 'json';
  content: string;
  price: number;
  isRequired: boolean; // general is always required
  isPublicAccess: boolean; // if true, users with general prompt can access
}

/**
 * Prompt interface extending Mongoose Document
 */
export interface IPrompt extends Document {
  title: string;
  description: string;
  content: string; // This will be the general prompt content for backward compatibility
  promptVersions: IPromptVersion[]; // New field for different versions
  tags: string[];
  category: string;
  price: number; // This will be the price for the general prompt
  creator: mongoose.Types.ObjectId;
  likes: number;
  downloads: number;
  images?: string[];
  views: number;
  rating: number;
  totalRatings: number;
  targetModels: string[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Prompt version schema for different prompting techniques
 */
const promptVersionSchema = new Schema<IPromptVersion>({
  type: {
    type: String,
    required: true,
    enum: ['general', 'zero-shot', 'few-shot', 'chain-of-thought', 'json'],
  },
  content: {
    type: String,
    required: true,
    trim: true,
  },
  price: {
    type: Number,
    required: true,
    min: [0, 'Price cannot be negative'],
  },
  isRequired: {
    type: Boolean,
    default: false,
  },
  isPublicAccess: {
    type: Boolean,
    default: false,
  },
});

/**
 * Prompt schema definition with validation and indexing
 */
const promptSchema = new Schema<IPrompt>({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters'],
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters'],
  },
  content: {
    type: String,
    required: [true, 'Content is required'],
    trim: true,
  },
  promptVersions: [{
    type: promptVersionSchema,
    default: [],
  }],
  tags: [{
    type: String,
    trim: true,
    lowercase: true,
  }],
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true,
    lowercase: true,
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative'],
  },
  creator: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Creator is required'],
  },
  likes: {
    type: Number,
    default: 0,
    min: 0,
  },
  downloads: {
    type: Number,
    default: 0,
    min: 0,
  },
  views: {
    type: Number,
    default: 0,
    min: 0,
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5,
  },
  totalRatings: {
    type: Number,
    default: 0,
    min: 0,
  },
  targetModels: [{
    type: String,
    trim: true,
  }],
  images: [{
    type: String,
    trim: true,
  }],
}, {
  timestamps: true,
});

// Add indexes for better performance
promptSchema.index({ creator: 1 });
promptSchema.index({ category: 1 });
promptSchema.index({ tags: 1 });
promptSchema.index({ createdAt: -1 });
promptSchema.index({ likes: -1 });
promptSchema.index({
  title: 'text',
  description: 'text',
  tags: 'text'
});

export default mongoose.models.Prompt || mongoose.model<IPrompt>('Prompt', promptSchema);