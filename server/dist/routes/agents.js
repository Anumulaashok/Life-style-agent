import { Router } from 'express';
import { agentGraph } from '../orchestrator/AgentGraph.js';
import { authService } from '../services/AuthService.js';
import { jobQueue } from '../queue/JobQueue.js';
export const agentsRouter = Router();
agentsRouter.post('/run', async (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    const session = token ? authService.verifyToken(token) : null;
    const userId = session?.userId ?? 'anonymous';
    const { input, async: runAsync } = req.body;
    if (!input) {
        res.status(400).json({ error: 'input required' });
        return;
    }
    if (runAsync) {
        const jobId = await jobQueue.enqueue('agent.run', { userId, input });
        res.json({ jobId, status: 'queued' });
        return;
    }
    const state = await agentGraph.run(userId, input);
    res.json(state);
});
agentsRouter.get('/catalog', (_req, res) => {
    res.json({
        agents: [
            { id: 'morning_planning', name: 'Morning Planning', premium: false },
            { id: 'coding_sprint', name: 'Coding Sprint', premium: true },
            { id: 'meeting_prep', name: 'Meeting Prep', premium: false },
            { id: 'burnout_prevention', name: 'Burnout Prevention', premium: false },
            { id: 'productivity', name: 'Productivity', premium: false },
            { id: 'communication', name: 'Communication', premium: false },
            { id: 'scheduling', name: 'Scheduling', premium: false },
            { id: 'health', name: 'Health', premium: false },
        ],
    });
});
