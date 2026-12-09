import { Article } from '../models/Article.js';
import { createError } from '../utils/httpError.js';
import { logError, logInfo } from '../utils/logger.js';
import mongoose from 'mongoose';

export async function getStats(req, res, next) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw createError({
        code: 'AUTH_REQUIRED',
        status: 401,
        message: 'Unauthorized',
        publicMessage: 'You must be logged in to view dashboard stats.',
      });
    }

    const stats = await Article.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: null,
          totalGenerated: {
            $sum: {
              $cond: [{ $in: ['$status', ['generated', 'humanised', 'detected', 'edited', 'published']] }, 1, 0],
            },
          },
          totalHumanised: {
            $sum: { $cond: [{ $in: ['$status', ['humanised', 'detected', 'edited', 'published']] }, 1, 0] },
          },
          avgDetectionScore: { $avg: '$detectionScore' },
          totalApiCost: { $sum: '$costs.totalCost' },
        },
      },
    ]);

    const recentArticles = await Article.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('_id keyword generatedTitle status detectionScore createdAt')
      .lean();

    const payload = stats[0] || {
      totalGenerated: 0,
      totalHumanised: 0,
      avgDetectionScore: null,
      totalApiCost: 0,
    };

    const response = {
      totalGenerated: payload.totalGenerated || 0,
      totalHumanised: payload.totalHumanised || 0,
      avgDetectionScore:
        payload.avgDetectionScore == null ? null : Number(payload.avgDetectionScore.toFixed(2)),
      totalApiCost: Number((payload.totalApiCost || 0).toFixed(6)),
      recentArticles,
    };

    logInfo('dashboardController.getStats', 'Dashboard stats fetched', {
      userId,
      totalGenerated: response.totalGenerated,
      totalHumanised: response.totalHumanised,
    });

    res.json({ stats: response });
  } catch (error) {
    logError('dashboardController.getStats', error, { userId: req.user?.userId });
    next(error);
  }
}

