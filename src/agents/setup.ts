import { registerAllTools } from '../tools';
import { memoryGraph } from '../memory/MemoryGraph';
import { initializeExecution } from '../execution/setup';

let ready = false;

export async function initializeAgents(): Promise<void> {
  if (ready) return;
  registerAllTools();
  await Promise.all([memoryGraph.hydrate(), initializeExecution()]);
  ready = true;
}
