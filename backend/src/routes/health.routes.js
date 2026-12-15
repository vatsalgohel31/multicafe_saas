import { Router } from 'express';
import { env } from '../config/env.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'cafe-saas-api',
    region: env.appRegion,
    timestamp: new Date().toISOString(),
  });
});

export default router;
