import { Router } from 'express';
import mongoose from 'mongoose';

const router = Router();

router.get('/health', (req, res) => {
  const payload = { ok: true };
  if (process.env.NODE_ENV !== 'production') {
    payload.db = {
      readyState: mongoose.connection.readyState,
      hasMongoUri: Boolean(process.env.MONGODB_URI),
      globalReadyState: globalThis.__auramMongoReadyState ?? null,
    };
  }
  res.json(payload);
});

export default router;

