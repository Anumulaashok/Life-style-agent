import { agentManager } from '../core/AgentManager';
import { conversationMemory } from '../memory/ConversationMemoryManager';
import { promptTemplates } from '../prompts/PromptTemplateSystem';
import type { AITask, TaskCategory, TaskPriority } from '../../store/taskStore';

export interface ParsedTaskResponse {
  tasks: Array<{
    title: string;
    category: TaskCategory;
    priority: TaskPriority;
    estimatedMinutes: number;
    suggestedOrder: number;
    deadlineHint: string | null;
  }>;
  focusRecommendation: string;
  productivityScore: number;
}

export class TaskIntelligenceEngine {
  async parseNaturalLanguage(
    input: string,
    existingTasks: AITask[],
  ): Promise<ParsedTaskResponse> {
    const prompt = promptTemplates.render('task_parse', {
      input,
      existingTasks: existingTasks.map(t => t.title).join(', ') || 'none',
    });

    const result = await agentManager.run(
      {
        prompt,
        context: {
          conversationHistory: conversationMemory.toAIMessages(),
          memorySnapshot: conversationMemory.getContextString(),
        },
      },
      'task',
    );

    try {
      const cleaned = result.text.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleaned) as ParsedTaskResponse;
    } catch {
      return {
        tasks: [
          {
            title: input.slice(0, 120),
            category: 'other',
            priority: 'medium',
            estimatedMinutes: 30,
            suggestedOrder: 1,
            deadlineHint: null,
          },
        ],
        focusRecommendation: 'Start with the highest-impact item first.',
        productivityScore: 70,
      };
    }
  }
}

export const taskIntelligence = new TaskIntelligenceEngine();
