export const colors = {
  background: '#070B14',
  backgroundElevated: '#0D1321',
  surface: 'rgba(16, 24, 40, 0.72)',
  surfaceBorder: 'rgba(99, 179, 237, 0.18)',
  glassHighlight: 'rgba(255, 255, 255, 0.06)',

  textPrimary: '#F0F6FF',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',

  neonCyan: '#22D3EE',
  neonPurple: '#A78BFA',
  neonPink: '#F472B6',
  neonGreen: '#34D399',

  accent: '#22D3EE',
  accentSecondary: '#818CF8',
  danger: '#FB7185',
  warning: '#FBBF24',
  success: '#34D399',

  bubbleGradientStart: '#0EA5E9',
  bubbleGradientEnd: '#8B5CF6',
  overlay: 'rgba(2, 6, 23, 0.55)',
} as const;

export type ColorKey = keyof typeof colors;
