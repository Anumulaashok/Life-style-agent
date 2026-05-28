import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { agentsRouter } from './routes/agents.js';
import { authRouter } from './routes/auth.js';
import { marketplaceRouter } from './routes/marketplace.js';
import { syncRouter } from './routes/sync.js';
export function createApp() {
    const app = express();
    app.use(cors({ origin: config.CORS_ORIGIN }));
    app.use(express.json({ limit: '2mb' }));
    app.get('/health', (_req, res) => {
        res.json({
            status: 'ok',
            service: 'lifepilot-api',
            version: '1.0.0',
            env: config.NODE_ENV,
        });
    });
    app.use('/v1/auth', authRouter);
    app.use('/v1/sync', syncRouter);
    app.use('/v1/agents', agentsRouter);
    app.use('/v1/marketplace', marketplaceRouter);
    return app;
}
