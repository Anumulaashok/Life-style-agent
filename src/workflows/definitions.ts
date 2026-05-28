import type { SpecialistAgentId } from '../agents/types';

export interface WorkflowStep {
  id: string;
  label: string;
  toolName?: string;
  agentId: SpecialistAgentId;
  payload?: Record<string, unknown>;
}

export interface WorkflowDefinition {
  id: string;
  name: string;
  description: string;
  emoji: string;
  steps: WorkflowStep[];
}

export const WORKFLOWS: WorkflowDefinition[] = [
  {
    id: 'morning_planning',
    name: 'Morning Planning',
    description: 'Review tasks, set priorities, plan the day',
    emoji: '🌅',
    steps: [
      { id: 's1', label: 'List active tasks', toolName: 'list_tasks', agentId: 'productivity' },
      { id: 's2', label: 'Summarize notifications', toolName: 'summarize_notifications', agentId: 'communication' },
      { id: 's3', label: 'Recall goals', toolName: 'recall_memory', agentId: 'productivity', payload: { query: 'goals' } },
    ],
  },
  {
    id: 'focus_session',
    name: 'Focus Session',
    description: '25-minute deep work sprint',
    emoji: '🎯',
    steps: [
      { id: 's1', label: 'Create focus task', toolName: 'create_task', agentId: 'productivity', payload: { title: 'Focus sprint', priority: 'high' } },
      { id: 's2', label: 'Schedule break', toolName: 'schedule_reminder', agentId: 'scheduling', payload: { title: 'Focus sprint complete', at: '+25m' } },
    ],
  },
  {
    id: 'end_of_day',
    name: 'End of Day Summary',
    description: 'Wrap up and plan tomorrow',
    emoji: '🌙',
    steps: [
      { id: 's1', label: 'List tasks', toolName: 'list_tasks', agentId: 'productivity' },
      { id: 's2', label: 'Save daily note', toolName: 'create_note', agentId: 'productivity', payload: { title: 'EOD Summary', content: 'Daily wrap-up' } },
    ],
  },
  {
    id: 'meeting_prep',
    name: 'Meeting Preparation',
    description: 'Prep notes and reminders before meetings',
    emoji: '📅',
    steps: [
      { id: 's1', label: 'Create prep note', toolName: 'create_note', agentId: 'scheduling', payload: { title: 'Meeting prep', content: 'Agenda and talking points' } },
      { id: 's2', label: 'Reminder 10 min before', toolName: 'schedule_reminder', agentId: 'scheduling', payload: { title: 'Meeting soon', at: '+10m' } },
    ],
  },
  {
    id: 'coding_sprint',
    name: 'Coding Sprint Mode',
    description: 'Dev focus with error tools ready',
    emoji: '💻',
    steps: [
      { id: 's1', label: 'Focus task', toolName: 'create_task', agentId: 'coding', payload: { title: 'Coding sprint', category: 'work', priority: 'high' } },
      { id: 's2', label: 'Recall dev goals', toolName: 'recall_memory', agentId: 'coding', payload: { query: 'development' } },
    ],
  },
];
