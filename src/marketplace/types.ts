export interface WorkflowPack {
  id: string;
  name: string;
  author: string;
  price: number;
  tier: 'free' | 'pro' | 'enterprise';
  installs: number;
  emoji: string;
  workflows: string[];
  description: string;
  installed?: boolean;
}

export interface CommunityWorkflow {
  id: string;
  packId: string;
  name: string;
  votes: number;
  author: string;
}
