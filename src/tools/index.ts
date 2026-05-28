import { toolRegistry } from './registry';
import { createTaskTool, listTasksTool } from './taskTools';
import { scheduleReminderTool } from './reminderTools';
import { summarizeNotificationsTool, draftReplyTool } from './notificationTools';
import { createNoteTool } from './noteTools';
import { openAppTool } from './appTools';
import { scheduleEventTool } from './calendarTools';
import { recallMemoryTool, storeGoalTool } from './memoryTools';
import {
  codeTodosTool,
  explainErrorTool,
  suggestCommitTool,
} from './codingTools';

let registered = false;

export function registerAllTools(): void {
  if (registered) return;
  [
    createTaskTool,
    listTasksTool,
    scheduleReminderTool,
    summarizeNotificationsTool,
    draftReplyTool,
    createNoteTool,
    openAppTool,
    scheduleEventTool,
    recallMemoryTool,
    storeGoalTool,
    explainErrorTool,
    suggestCommitTool,
    codeTodosTool,
  ].forEach(t => toolRegistry.register(t));
  registered = true;
}

export { toolRegistry };
