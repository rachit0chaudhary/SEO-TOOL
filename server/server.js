import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import mongoose from 'mongoose';
import morgan from 'morgan';

import { connectDb } from './config/db.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import articleRoutes from './routes/articleRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import { logError, logInfo } from './utils/logger.js';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/articles', articleRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

app.use(errorHandler);

const port = Number(process.env.PORT) || 7007;

async function start() {
  try {
    mongoose.connection
      .on('connected', () => logInfo('db', 'MongoDB connected'))
      .on('disconnected', () => logInfo('db', 'MongoDB disconnected'))
      .on('error', (e) => logError('db', e));

    if (process.env.MONGODB_URI) {
      try {
        await connectDb(process.env.MONGODB_URI);
        logInfo('server', 'MongoDB connectDb succeeded');
      } catch (dbErr) {
        logError('server', dbErr, { message: 'MongoDB connection failed' });
      }
    } else {
      logInfo('server', 'MongoDB not configured (no MONGODB_URI)');
    }

    app.listen(port, () => {
      logInfo('server', 'HTTP server listening', { port });
    });
  } catch (err) {
    logError('server', err, { message: 'Failed to start server' });
    process.exit(1);
  }
}

start();

