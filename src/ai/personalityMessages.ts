import { PersonalityMessage } from './types';

export const personalityMessages: PersonalityMessage[] = [
  { text: 'Focus mode activated 🚀', mood: 'focused' },
  { text: 'Stop opening random tabs 😑', mood: 'sassy' },
  { text: 'You got this boss.', mood: 'supportive' },
  { text: 'Hydrate. Your brain is 75% water.', mood: 'playful' },
  { text: 'One task at a time. Multitasking is a myth.', mood: 'focused' },
  { text: 'That meeting could have been a note.', mood: 'sassy' },
  { text: 'Tiny wins stack into big days ✨', mood: 'supportive' },
  { text: 'Close the loop — finish what you started.', mood: 'focused' },
  { text: 'Your future self is cheering right now.', mood: 'supportive' },
  { text: 'Screens down for 2 minutes. Trust me.', mood: 'playful' },
];

export const quickSuggestions = [
  { id: '1', label: 'Plan my day', prompt: 'Help me plan a productive day.' },
  { id: '2', label: 'Focus sprint', prompt: 'Start a 25-minute focus sprint.' },
  { id: '3', label: 'Prioritize tasks', prompt: 'Prioritize my top 3 tasks.' },
  { id: '4', label: 'Motivate me', prompt: 'Give me a quick motivational boost.' },
];
