import type { WorkflowPack } from './types';

/** Local catalog — synced from API when online */
export const BUILTIN_WORKFLOW_PACKS: WorkflowPack[] = [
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
    description: 'PR review, debug assist, commit workflows.',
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
    description: 'Habit tracking and wellness nudges.',
  },
];
