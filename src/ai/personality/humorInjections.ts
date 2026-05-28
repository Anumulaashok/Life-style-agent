export const HUMOR_INJECTIONS = [
  'You opened Instagram during work hours again 👀',
  'Task completed. Dopamine unlocked.',
  'Your productivity graph is finally recovering.',
  'Focus mode activated 🚀',
  'Stop opening random tabs 😑',
  'You got this boss.',
  'That meeting could have been a voice note.',
  'Hydrate or hallucinate — your choice.',
  'One tab, one task, one legend.',
  'Your future self just sent a thank-you note.',
];

export function getRandomHumorLine(): string {
  return HUMOR_INJECTIONS[Math.floor(Math.random() * HUMOR_INJECTIONS.length)];
}

export function maybeInjectHumor(base: string, probability = 0.15): string {
  if (Math.random() > probability) {
    return base;
  }
  return `${base}\n\n_${getRandomHumorLine()}_`;
}
