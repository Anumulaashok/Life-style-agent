import { conversationMemory } from '../../ai/memory/ConversationMemoryManager';
import { useContextStore } from '../../store/contextStore';
import { communicationAgent } from '../specialists/CommunicationAgent';
import { codingAgent } from '../specialists/CodingAgent';
import { healthAgent } from '../specialists/HealthAgent';
import { productivityAgent } from '../specialists/ProductivityAgent';
import { researchAgent } from '../specialists/ResearchAgent';
import { schedulingAgent } from '../specialists/SchedulingAgent';
import type { AgentAction, SpecialistAgentId } from '../types';
import { agentCollaborationLayer } from '../collaboration/AgentCollaborationLayer';
import { predictiveProductivityEngine } from '../../prediction/PredictiveProductivityEngine';
import { useTaskStore } from '../../store/taskStore';
import { executionEngine } from '../../execution/ExecutionEngine';
import { actionEngine } from './ActionExecutionEngine';
import { approvalManager } from './ApprovalManager';
import { taskRouter } from './TaskRouter';
import { workflowEngine } from './WorkflowEngine';

const specialists = {
  productivity: productivityAgent,
  communication: communicationAgent,
  scheduling: schedulingAgent,
  coding: codingAgent,
  research: researchAgent,
  health: healthAgent,
};

class AgentOrchestrator {
  async handleUserIntent(input: string): Promise<{
    routed: ReturnType<typeof taskRouter.route>;
    actions: AgentAction[];
    reply?: string;
    useGemini?: boolean;
  }> {
    const fg = useContextStore.getState().snapshot?.foregroundApp;
    const routed = taskRouter.route(input, fg?.category);

    const actions: AgentAction[] = [];

    if (/draft.*reply|reply to/i.test(input)) {
      const match = input.match(/reply to (\w+)|draft.*?(?:to|for) (\w+)/i);
      const recipient = match?.[1] ?? match?.[2] ?? 'contact';
      actions.push(
        await communicationAgent.draftReply(
          recipient,
          input,
        ),
      );
    }

    if (/focus sprint|focus mode|focus session/i.test(input)) {
      const run = await workflowEngine.execute('focus_session');
      void run;
    }

    if (/morning plan|plan my day/i.test(input)) {
      await workflowEngine.execute('morning_planning');
    }

    if (/eod|end of day/i.test(input)) {
      await workflowEngine.execute('end_of_day');
    }

    if (/error|stack trace|exception/i.test(input) && routed.agentId === 'coding') {
      actions.push(
        await codingAgent.explainError(input, input, detectLanguage(input)),
      );
    }

    if (/commit message/i.test(input)) {
      actions.push(await codingAgent.suggestCommit(input));
    }

    if (/overload|too much work|balance my schedule/i.test(input)) {
      const active = useTaskStore.getState().tasks.filter(t => !t.completed);
      const forecast = predictiveProductivityEngine.forecastWorkload(active, 50);
      const session = await agentCollaborationLayer.runCollaborativeSession(
        input,
        forecast,
        active.length,
      );
      return {
        routed,
        actions: session.actions,
        reply: session.summary,
        useGemini: false,
      };
    }

    if (/prepare.*interview|prepare me for|plan for tomorrow/i.test(input)) {
      const plan = await executionEngine.createPlan(input);
      await executionEngine.submitPlan(plan);
      return {
        routed,
        actions,
        reply: `I built a ${plan.steps.length}-step execution plan for your goal. Open **Agents** to preview and approve steps.`,
        useGemini: false,
      };
    }

    if (actions.length === 0 && /create task|add task/i.test(input)) {
      const title = input.replace(/create task|add task/gi, '').trim() || 'New task';
      actions.push(await productivityAgent.createTask(title));
    }

    const pending = actions.filter(a => a.status === 'pending_approval');
    const executed = actions.filter(a => a.status === 'executed');

    let reply: string | undefined;
    let useGemini = false;

    if (pending.length > 0) {
      reply = `${specialists[routed.agentId].name} prepared ${pending.length} action(s). Open **Agents** to approve.`;
    } else if (executed.length > 0) {
      reply = `Done — ${specialists[routed.agentId].name} ran ${executed.length} action(s):\n${executed.map(a => `• ${a.result}`).join('\n')}`;
    } else if (actions.length === 0) {
      useGemini = true;
    }

    return { routed, actions, reply, useGemini };
  }

  getSpecialist(id: SpecialistAgentId) {
    return specialists[id];
  }

  listSpecialists() {
    return Object.values(specialists).map(s => ({
      id: s.id,
      name: s.name,
      description: s.description,
    }));
  }

  approveAction(action: AgentAction): Promise<AgentAction> {
    return actionEngine.executeApproved({ ...action, status: 'approved' });
  }

  rejectAction(actionId: string): void {
    void actionId;
  }

  getApprovalPrefs() {
    return approvalManager.getPreferences();
  }

  setApprovalPrefs(prefs: Parameters<typeof approvalManager.setPreferences>[0]) {
    approvalManager.setPreferences(prefs);
  }
}

function detectLanguage(input: string): string {
  if (/spring|java|bean/i.test(input)) return 'spring';
  if (/python|django/i.test(input)) return 'python';
  if (/react|tsx|jsx/i.test(input)) return 'react';
  if (/node|npm|express/i.test(input)) return 'node';
  return 'node';
}

export const agentOrchestrator = new AgentOrchestrator();
