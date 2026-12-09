import mongoose from 'mongoose';

const ArticleSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  // User inputs
  keyword: { type: String, required: true },
  tags: [{ type: String }],
  metaDescription: { type: String },
  tone: { type: String, default: 'conversational' },
  targetAudience: { type: String },
  wordCount: { type: Number, default: 1100 },

  // Prompt tracking (for quality experiments)
  promptVersion: { type: String },

  // Custom prompt tab support (user-supplied prompt)
  customPrompt: { type: String },

  // Content versions — never overwrite, always preserve
  rawContent: { type: String }, // Claude output — immutable after generation
  humanisedContent: { type: String }, // immutable after first set
  editedContent: { type: String }, // user edits — overwrite allowed

  // SEO data from DataForSEO
  seoData: {
    searchVolume: Number,
    difficulty: Number,
    relatedKeywords: [String],
  },

  // Humanisation tracking
  humanisationTier: {
    type: String,
    enum: ['beginner', 'pro', 'pro_plus'],
    default: 'beginner',
  },
  humanisedAt: { type: Date },

  // AI detection results
  detectionScore: { type: Number }, // 0-100, lower = more human
  detectionTier: { type: String, enum: ['beginner', 'pro', 'pro_plus'] },
  detectionTool: { type: String },
  detectedAt: { type: Date },

  // Status machine
  status: {
    type: String,
    enum: ['pending', 'generated', 'humanised', 'detected', 'edited', 'published'],
    default: 'pending',
  },

  // Cost tracking (USD)
  costs: {
    claudeInputTokens: Number,
    claudeOutputTokens: Number,
    claudeCost: Number,
    seoCost: Number,
    humanisationCost: Number,
    detectionCost: Number,
    totalCost: Number,
  },

  // Metadata
  generatedTitle: { type: String },
  actualWordCount: { type: Number },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

ArticleSchema.pre('save', function preSave(next) {
  this.updatedAt = new Date();
  next();
});

export const Article =
  mongoose.models.Article || mongoose.model('Article', ArticleSchema);

