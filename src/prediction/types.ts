export type PredictionSeverity = 'info' | 'warning' | 'critical';

export interface ProductivityPrediction {
  id: string;
  type:
    | 'schedule_shift'
    | 'overload'
    | 'deadline_risk'
    | 'burnout'
    | 'focus_window'
    | 'distraction';
  severity: PredictionSeverity;
  title: string;
  message: string;
  suggestedAction?: string;
  confidence: number;
  createdAt: number;
}

export interface WorkloadForecast {
  score: number;
  spilloverRisk: boolean;
  recommendedReprioritize: boolean;
  narrative: string;
}
