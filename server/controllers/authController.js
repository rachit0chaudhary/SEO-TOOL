import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import { User } from '../models/User.js';

function ensureDbReady() {
  if (!process.env.MONGODB_URI || mongoose.connection.readyState !== 1) {
    const err = new Error(
      `Database not connected (set MONGODB_URI in server/.env). readyState=${mongoose.connection.readyState} hasMongoUri=${Boolean(process.env.MONGODB_URI)}`
    );
    err.statusCode = 503;
    throw err;
  }
}

function signToken(userId) {
  if (!process.env.JWT_SECRET) {
    const err = new Error('Server auth not configured (missing JWT_SECRET)');
    err.statusCode = 500;
    throw err;
  }

  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn });
}

function sanitizeUser(user) {
  return {
    id: user._id,
    username: user.username,
    email: user.email,
    createdAt: user.createdAt,
    articlesGeneratedToday: user.articlesGeneratedToday,
    lastGenerationDate: user.lastGenerationDate,
    totalArticlesGenerated: user.totalArticlesGenerated,
    totalCostIncurred: user.totalCostIncurred,
  };
}

export async function register(req, res, next) {
  try {
    ensureDbReady();
    const { username, email, password } = req.body || {};

    if (!username || !email || !password) {
      const err = new Error('username, email, and password are required');
      err.statusCode = 400;
      throw err;
    }

    if (String(password).length < 8) {
      const err = new Error('Password must be at least 8 characters');
      err.statusCode = 400;
      throw err;
    }

    const existing = await User.findOne({
      $or: [{ username }, { email: String(email).toLowerCase() }],
    }).lean();

    if (existing) {
      const err = new Error('Username or email already in use');
      err.statusCode = 409;
      throw err;
    }

    const hashed = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      username: String(username).trim(),
      email: String(email).toLowerCase().trim(),
      password: hashed,
    });

    const token = signToken(user._id.toString());
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    ensureDbReady();
    const { username, password } = req.body || {};

    if (!username || !password) {
      const err = new Error('username and password are required');
      err.statusCode = 400;
      throw err;
    }

    const user = await User.findOne({
      $or: [{ username }, { email: String(username).toLowerCase() }],
    });

    if (!user) {
      const err = new Error('Invalid credentials');
      err.statusCode = 401;
      throw err;
    }

    const ok = await bcrypt.compare(String(password), user.password);
    if (!ok) {
      const err = new Error('Invalid credentials');
      err.statusCode = 401;
      throw err;
    }

    const token = signToken(user._id.toString());
    res.json({ token, user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function getMe(req, res, next) {
  try {
    ensureDbReady();
    const userId = req.user?.userId;
    if (!userId) {
      const err = new Error('Unauthorized');
      err.statusCode = 401;
      throw err;
    }

    const user = await User.findById(userId).lean();
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    res.json({ user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
}

