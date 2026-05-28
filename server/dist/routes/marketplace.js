import { Router } from 'express';
/** Curated workflow packs — community architecture ready */
export const MARKETPLACE_PACKS = [
    {
        id: 'startup-founder',
        name: 'Startup Founder Pack',
        author: 'LifePilot',
        price: 0,
        tier: 'free',
        installs: 1240,
        emoji: '🚀',
        workflows: ['morning_planning', 'focus_session', 'end_of_day'],
        description: 'Daily planning, focus sprints, EOD reviews for founders.',
    },
    {
        id: 'coding-pro',
        name: 'Coding Pro Pack',
        author: 'LifePilot',
        price: 4.99,
        tier: 'pro',
        installs: 890,
        emoji: '💻',
        workflows: ['focus_session', 'coding_sprint'],
        description: 'PR review, debug assist, commit workflows for engineers.',
    },
    {
        id: 'interview-prep',
        name: 'Interview Preparation',
        author: 'Community',
        price: 2.99,
        tier: 'pro',
        installs: 2100,
        emoji: '🎯',
        workflows: ['morning_planning', 'meeting_prep'],
        description: 'Roadmap, mock prep, reminder automation.',
    },
    {
        id: 'fitness-routine',
        name: 'Fitness & Habits',
        author: 'Community',
        price: 0,
        tier: 'free',
        installs: 560,
        emoji: '💪',
        workflows: ['health_break', 'morning_planning'],
        description: 'Habit tracking, break reminders, wellness nudges.',
    },
];
export const marketplaceRouter = Router();
marketplaceRouter.get('/packs', (_req, res) => {
    res.json({ packs: MARKETPLACE_PACKS });
});
marketplaceRouter.get('/packs/:id', (req, res) => {
    const pack = MARKETPLACE_PACKS.find(p => p.id === req.params.id);
    if (!pack) {
        res.status(404).json({ error: 'pack not found' });
        return;
    }
    res.json(pack);
});
marketplaceRouter.post('/install/:id', (req, res) => {
    const pack = MARKETPLACE_PACKS.find(p => p.id === req.params.id);
    if (!pack) {
        res.status(404).json({ error: 'pack not found' });
        return;
    }
    res.json({ installed: true, packId: pack.id, workflows: pack.workflows });
});
