import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import compression from 'compression';
import path from 'path';
import { env } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { errorHandler } from './utils/errorHandler.js';
import { scheduleUploadCleanup } from './utils/storage/scheduleUploadCleanup.js';

import authRoutes from './modules/auth/auth.routes.js';
import retailersRoutes from './modules/retailers/retailers.routes.js';
import templatesRoutes from './modules/templates/templates.routes.js';
import assetsRoutes from './modules/assets/assets.routes.js';
import profileRoutes from './modules/profile/profile.routes.js';
import securityRoutes from './modules/security/security.routes.js';
import scanRoutes from './modules/scan/scan.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import leadsRoutes from './modules/leads/leads.routes.js';
import demoRequestsRoutes from './modules/demoRequests/demoRequests.routes.js';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression());
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  }),
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

const uploadsPath = path.resolve(process.cwd(), env.STORAGE_LOCAL_PATH);
app.use(
  '/uploads',
  express.static(uploadsPath, {
    maxAge: '365d',
    immutable: true,
    etag: true,
  }),
);

app.get('/', (_req, res) => {
  res.json({
    success: true,
    name: 'Brand Mirror API',
    health: '/api/health',
    docs: 'All endpoints are under /api',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ success: true, message: 'MIRROR API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/retailers', retailersRoutes);
app.use('/api/templates', templatesRoutes);
app.use('/api/assets', assetsRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/security', securityRoutes);
app.use('/api/scan', scanRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/demo-requests', demoRequestsRoutes);
app.use('/api/admin', adminRoutes);

app.use(errorHandler);

async function start() {
  await connectDatabase();
  scheduleUploadCleanup();
  app.listen(env.PORT, () => {
    console.log(`MIRROR API running on http://localhost:${env.PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

export default app;
