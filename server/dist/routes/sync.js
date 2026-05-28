import { Router } from 'express';
import { authService } from '../services/AuthService.js';
import { syncService } from '../services/SyncService.js';
import { vectorStore } from '../vector/VectorStore.js';
export const syncRouter = Router();
function requireAuth(req, res) {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
        res.status(401).json({ error: 'unauthorized' });
        return null;
    }
    const session = authService.verifyToken(token);
    if (!session) {
        res.status(401).json({ error: 'invalid token' });
        return null;
    }
    return session.userId;
}
syncRouter.post('/push', async (req, res) => {
    const userId = requireAuth(req, res);
    if (!userId)
        return;
    const { payload, deviceId } = req.body;
    const result = await syncService.push(userId, (payload ?? {}), deviceId);
    res.json(result);
});
syncRouter.get('/pull', async (req, res) => {
    const userId = requireAuth(req, res);
    if (!userId)
        return;
    const result = await syncService.pull(userId);
    res.json(result);
});
syncRouter.post('/memory/search', async (req, res) => {
    const userId = requireAuth(req, res);
    if (!userId)
        return;
    const { query } = req.body;
    const results = await vectorStore.search(userId, query ?? '', 15);
    res.json({ results });
});
