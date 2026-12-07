import React from 'react';
import { AlarmClock, BellRing, Check, Clock, Volume2 } from 'lucide-react';
import { AudioTone, ReminderItem } from '../types';
import { getToneName } from '../lib/audioEngine';
import { formatTriggerDisplay } from '../lib/recurrence';
import { ThemeDefinition } from '../lib/themes';

interface ActiveAlarmBannerProps {
  reminder: ReminderItem | null;
  customTones: AudioTone[];
  snoozeDurations: number[];
  theme: ThemeDefinition;
  onDismiss: () => void;
  onSnooze: (minutes: number) => void;
}

export const ActiveAlarmBanner: React.FC<ActiveAlarmBannerProps> = ({
  reminder,
  customTones,
  snoozeDurations,
  theme,
  onDismiss,
  onSnooze,
}) => {
  if (!reminder) return null;

  const activeToneId =
    reminder.alertKind === 'alarm' ? reminder.ringtoneId : reminder.notificationToneId;
  const toneLabel = getToneName(activeToneId, customTones);
  const durations = snoozeDurations.length > 0 ? snoozeDurations : [5, 10, 30];

  return (
    <div
      className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4"
      role="alertdialog"
      aria-live="assertive"
      aria-label="Active reminder alarm"
    >
      <div
        className={`w-full max-w-xl p-5 ${theme.panelClass} border-2 ${
          theme.isDark
            ? 'border-[#D4AF37]'
            : theme.id === 'monochrome'
            ? 'border-[#0A0A0A]'
            : 'border-[#435B11]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 animate-bounce ${
                theme.isDark
                  ? 'bg-[#D4AF37] text-[#0B0F14]'
                  : theme.id === 'monochrome'
                  ? 'bg-[#0A0A0A] text-white'
                  : 'bg-[#435B11] text-white'
              }`}
            >
              {reminder.alertKind === 'alarm' ? (
                <AlarmClock className="w-5 h-5" />
              ) : (
                <BellRing className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className={`text-xs font-medium flex items-center gap-2 ${theme.accentTextClass}`}>
                <span>{reminder.alertKind === 'alarm' ? 'Alarm Ringing' : 'Reminder Alert'}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 truncate">
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  {toneLabel}
                </span>
              </div>
              <h4 className={`text-lg font-semibold truncate mt-0.5 ${theme.bodyTextClass}`}>
                {reminder.title}
              </h4>
              <p className={`text-xs font-mono-tabular ${theme.mutedTextClass}`}>
                Scheduled for {formatTriggerDisplay(reminder.triggerAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {durations.map((mins, idx) => (
              <button
                key={mins}
                type="button"
                onClick={() => onSnooze(mins)}
                className={`px-3 py-2 text-xs font-medium font-mono-tabular inline-flex items-center gap-1.5 ${theme.secondaryButtonClass} whitespace-nowrap`}
              >
                {idx === 0 && <Clock className="w-3.5 h-3.5" />}
                {idx === 0 ? `Snooze ${mins}m` : `${mins}m`}
              </button>
            ))}
            <button
              type="button"
              onClick={onDismiss}
              className={`px-4 py-2 text-xs inline-flex items-center gap-1.5 ${theme.primaryButtonClass} whitespace-nowrap`}
            >
              <Check className="w-3.5 h-3.5" />
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
