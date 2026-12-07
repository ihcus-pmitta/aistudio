import React from 'react';
import { Check, Palette, X } from 'lucide-react';
import { TASK_ACCENT_PRESETS } from '../lib/taskColors';
import { ThemeDefinition } from '../lib/themes';

interface TaskAccentPickerProps {
  value: string;
  onChange: (hex: string) => void;
  theme: ThemeDefinition;
  labelClassName?: string;
}

export const TaskAccentPicker: React.FC<TaskAccentPickerProps> = ({
  value,
  onChange,
  theme,
  labelClassName,
}) => {
  const normalizedValue = value.trim().toLowerCase();
  const isPresetSelected = TASK_ACCENT_PRESETS.some(
    (preset) => preset.hex.toLowerCase() === normalizedValue
  );
  const hasCustomHex = Boolean(normalizedValue && !isPresetSelected);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1.5">
        <Palette className={`w-3.5 h-3.5 shrink-0 ${labelClassName ?? theme.mutedTextClass}`} />
        <span className={`text-xs ${labelClassName ?? theme.mutedTextClass}`}>
          Task accent color
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Task accent color">
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Default task color (no accent)"
          aria-pressed={!normalizedValue}
          title="Default (none)"
          className={`w-6 h-6 rounded-full border flex items-center justify-center text-[11px] transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current ${
            theme.isDark
              ? 'bg-white/5 border-white/25 text-white/70'
              : 'bg-white border-black/20 text-black/60'
          } ${
            !normalizedValue
              ? theme.isDark
                ? 'ring-2 ring-white/80 ring-offset-1 ring-offset-[#10171F] scale-105'
                : 'ring-2 ring-black/60 ring-offset-1 ring-offset-white scale-105'
              : 'hover:scale-105 opacity-80 hover:opacity-100'
          }`}
        >
          <X className="w-3 h-3" />
        </button>

        {TASK_ACCENT_PRESETS.map((preset) => {
          const active = normalizedValue === preset.hex.toLowerCase();
          return (
            <button
              key={preset.hex}
              type="button"
              onClick={() => onChange(active ? '' : preset.hex)}
              aria-label={`${preset.name} accent color`}
              aria-pressed={active}
              title={preset.name}
              style={{ backgroundColor: preset.hex }}
              className={`w-6 h-6 rounded-full flex items-center justify-center text-white transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current ${
                active
                  ? theme.isDark
                    ? 'ring-2 ring-white ring-offset-1 ring-offset-[#10171F] scale-110'
                    : 'ring-2 ring-black/75 ring-offset-1 ring-offset-white scale-110'
                  : 'hover:scale-110'
              }`}
            >
              {active && <Check className="w-3.5 h-3.5 drop-shadow-xs" />}
            </button>
          );
        })}

        <label
          title="Pick custom hex color"
          className={`relative w-6 h-6 rounded-full border flex items-center justify-center cursor-pointer transition-transform hover:scale-110 focus-within:ring-2 focus-within:ring-current ${
            hasCustomHex
              ? theme.isDark
                ? 'border-white/70 ring-2 ring-white ring-offset-1 ring-offset-[#10171F] scale-110'
                : 'border-black/40 ring-2 ring-black/75 ring-offset-1 ring-offset-white scale-110'
              : theme.isDark
              ? 'border-white/30 bg-white/10 text-white/80'
              : 'border-black/20 bg-white text-black/70'
          }`}
          style={hasCustomHex ? { backgroundColor: normalizedValue } : undefined}
        >
          <input
            type="color"
            value={normalizedValue || '#0284c7'}
            onChange={(e) => onChange(e.target.value)}
            aria-label="Pick custom accent color"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          {hasCustomHex ? (
            <Check className="w-3.5 h-3.5 text-white drop-shadow-xs pointer-events-none" />
          ) : (
            <span className="text-[11px] font-semibold leading-none pointer-events-none">+</span>
          )}
        </label>
      </div>
    </div>
  );
};
