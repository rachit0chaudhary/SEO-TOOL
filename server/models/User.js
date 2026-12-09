import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true }, // bcrypt hashed
  createdAt: { type: Date, default: Date.now },

  // Usage tracking
  articlesGeneratedToday: { type: Number, default: 0 },
  lastGenerationDate: { type: Date },
  totalArticlesGenerated: { type: Number, default: 0 },
  totalCostIncurred: { type: Number, default: 0 },
});

export const User = mongoose.models.User || mongoose.model('User', UserSchema);

