import type { CSSProperties } from 'react';

export interface TaskAccentPreset {
  name: string;
  hex: string;
}

export const TASK_ACCENT_PRESETS: TaskAccentPreset[] = [
  { name: 'Coral', hex: '#E11D48' },
  { name: 'Amber', hex: '#D97706' },
  { name: 'Emerald', hex: '#16A34A' },
  { name: 'Teal', hex: '#0D9488' },
  { name: 'Sky', hex: '#0284C7' },
  { name: 'Indigo', hex: '#4F46E5' },
  { name: 'Plum', hex: '#9333EA' },
];

export function hexToRgba(hex: string, alpha: number): string | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return null;
  }
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : cleaned;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getTaskAccentStyle(
  accentColor: string | undefined,
  isDark: boolean
): CSSProperties | undefined {
  if (!accentColor) return undefined;
  const bg = hexToRgba(accentColor, isDark ? 0.14 : 0.08);
  const border = hexToRgba(accentColor, isDark ? 0.55 : 0.38);
  if (!bg || !border) return undefined;
  return {
    backgroundColor: bg,
    borderColor: border,
  };
}
