import mongoose, { Schema, Document } from 'mongoose';

export interface IAssistant extends Document {
  name: string;
  description?: string;
  model: string;
  temperature: number;
  systemPrompt?: string;
  userId: mongoose.Types.ObjectId;
  openaiAssistantId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const assistantSchema = new Schema<IAssistant>(
  {
    name: {
      type: String,
      required: [true, 'Assistant name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    model: {
      type: String,
      required: [true, 'Model is required'],
      enum: {
        values: ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo', 'gpt-4o', 'gpt-4o-mini'],
        message: 'Invalid model selected',
      },
      default: 'gpt-3.5-turbo',
    },
    temperature: {
      type: Number,
      required: [true, 'Temperature is required'],
      min: [0, 'Temperature must be between 0 and 2'],
      max: [2, 'Temperature must be between 0 and 2'],
      default: 0.7,
    },
    systemPrompt: {
      type: String,
      trim: true,
      maxlength: [2000, 'System prompt cannot exceed 2000 characters'],
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    openaiAssistantId: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
assistantSchema.index({ userId: 1, createdAt: -1 });

const Assistant = mongoose.model<IAssistant>('Assistant', assistantSchema);

export default Assistant;

