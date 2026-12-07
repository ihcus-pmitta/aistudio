import React, { useState } from 'react';
import { Clock, Plus, RotateCcw, X } from 'lucide-react';
import { ThemeDefinition } from '../lib/themes';

interface SnoozeSettingsPanelProps {
  snoozeDurations: number[];
  theme: ThemeDefinition;
  onChangeDurations: (next: number[]) => void;
}

const PRESET_DURATIONS = [1, 5, 10, 15, 30, 60];
export const DEFAULT_SNOOZE_DURATIONS = [5, 10, 30];

export const SnoozeSettingsPanel: React.FC<SnoozeSettingsPanelProps> = ({
  snoozeDurations,
  theme,
  onChangeDurations,
}) => {
  const [customMinutes, setCustomMinutes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const togglePreset = (minutes: number) => {
    setError(null);
    if (snoozeDurations.includes(minutes)) {
      if (snoozeDurations.length <= 1) {
        setError('Keep at least one snooze duration.');
        return;
      }
      onChangeDurations(snoozeDurations.filter((m) => m !== minutes));
    } else {
      onChangeDurations([...snoozeDurations, minutes].sort((a, b) => a - b));
    }
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.round(Number(customMinutes));
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 240) {
      setError('Enter a duration between 1 and 240 minutes.');
      return;
    }
    setError(null);
    if (!snoozeDurations.includes(parsed)) {
      onChangeDurations([...snoozeDurations, parsed].sort((a, b) => a - b));
    }
    setCustomMinutes('');
  };

  const handleRemove = (minutes: number) => {
    if (snoozeDurations.length <= 1) {
      setError('Keep at least one snooze duration.');
      return;
    }
    setError(null);
    onChangeDurations(snoozeDurations.filter((m) => m !== minutes));
  };

  const handleReset = () => {
    setError(null);
    onChangeDurations(DEFAULT_SNOOZE_DURATIONS);
  };

  return (
    <section className={`p-5 ${theme.panelClass}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className={`text-lg font-semibold ${theme.headingClass}`}>Alarm Snooze Settings</h2>
          <p className={`text-xs mt-0.5 ${theme.mutedTextClass}`}>
            Customize snooze buttons shown when an alarm rings
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className={`px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1 ${theme.secondaryButtonClass} whitespace-nowrap`}
          title="Reset to 5, 10, and 30 minutes"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* Quick Presets */}
      <div className="mt-4">
        <div className={`text-xs font-medium mb-2 ${theme.mutedTextClass}`}>Quick presets</div>
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_DURATIONS.map((mins) => {
            const active = snoozeDurations.includes(mins);
            return (
              <button
                key={mins}
                type="button"
                onClick={() => togglePreset(mins)}
                className={`px-3 py-1.5 text-xs font-mono-tabular transition-colors cursor-pointer whitespace-nowrap ${
                  active ? theme.primaryButtonClass : theme.secondaryButtonClass
                }`}
                aria-pressed={active}
              >
                {mins} min
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Minute Input */}
      <form onSubmit={handleAddCustom} className="mt-4 flex items-center gap-2">
        <input
          type="number"
          min={1}
          max={240}
          value={customMinutes}
          onChange={(e) => setCustomMinutes(e.target.value)}
          placeholder="Custom minutes (e.g. 20)"
          aria-label="Custom snooze duration in minutes"
          className={`flex-1 px-3 py-2 text-xs font-mono-tabular ${theme.inputClass}`}
        />
        <button
          type="submit"
          className={`px-3 py-2 text-xs font-medium inline-flex items-center gap-1 ${theme.secondaryButtonClass} whitespace-nowrap`}
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </form>

      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}

      {/* Active Banner Preview */}
      <div className={`mt-4 pt-3 border-t ${theme.dividerClass}`}>
        <div className={`text-xs font-medium mb-2 ${theme.mutedTextClass}`}>
          Active alarm banner buttons
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {snoozeDurations.map((mins, idx) => (
            <div
              key={mins}
              className={`inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-mono-tabular rounded-lg border ${theme.dividerClass} ${
                theme.isDark ? 'bg-[#0E141B]' : 'bg-black/[0.02]'
              } ${theme.bodyTextClass}`}
            >
              {idx === 0 && <Clock className="w-3 h-3 opacity-70" />}
              <span>{idx === 0 ? `Snooze ${mins}m` : `${mins}m`}</span>
              <button
                type="button"
                onClick={() => handleRemove(mins)}
                aria-label={`Remove ${mins} minute snooze option`}
                className={`p-0.5 rounded hover:text-red-500 cursor-pointer ${theme.mutedTextClass}`}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
