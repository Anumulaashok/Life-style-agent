export interface UiNodeSnapshot {
  text: string;
  viewId: string;
  className: string;
  clickable: boolean;
  editable: boolean;
  scrollable: boolean;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface UiTreeDump {
  success: boolean;
  error?: string;
  packageName?: string;
  nodes?: UiNodeSnapshot[];
  nodeCount?: number;
}

export type AccessibilityActionType =
  | 'open_app'
  | 'click_text'
  | 'click_view_id'
  | 'set_text'
  | 'scroll_forward'
  | 'back'
  | 'wait';

export interface AccessibilityActionStep {
  type: AccessibilityActionType;
  target?: string;
  value?: string;
  packageName?: string;
  partialMatch?: boolean;
  label: string;
  risk: 'low' | 'medium' | 'high';
}
