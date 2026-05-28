import { agentManager } from './core/AgentManager';
import { AssistantAgent } from './agents/AssistantAgent';
import { TaskAgent } from './agents/TaskAgent';
import { PlannerAgent } from './agents/PlannerAgent';
import { createTaskTool, listTasksTool } from './tools/taskTools';
import { toolEngine } from './tools/ToolExecutionEngine';
import { env } from '../config/env';
import { emotionalIntelligence, MODE_TONE_MAP } from '../intelligence/emotional/EmotionalIntelligenceLayer';
import { aiService } from '../services/ai/AIService';
import { installGlobalErrorHandler } from '../platform/monitoring/CrashReporter';
import { personalityEngine } from './personality/PersonalityEngine';

let initialized = false;

export function initializeAI(): void {
  if (initialized) {
    return;
  }

  agentManager.register(new AssistantAgent());
  agentManager.register(new TaskAgent());
  agentManager.register(new PlannerAgent());

  toolEngine.register(createTaskTool);
  toolEngine.register(listTasksTool);

  void aiService.initialize();
  if (env.crashReportingEnabled) {
    installGlobalErrorHandler();
  }
  void emotionalIntelligence.hydrate().then(() => {
    const mode = emotionalIntelligence.getMode();
    if (mode === 'motivational' && env.defaultPersonalityMode !== 'motivational') {
      void emotionalIntelligence.setMode(env.defaultPersonalityMode);
      personalityEngine.setTone(MODE_TONE_MAP[env.defaultPersonalityMode]);
    }
  });

  initialized = true;
}
