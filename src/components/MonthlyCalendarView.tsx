import React, { useMemo } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { ReminderItem } from '../types';
import { ThemeDefinition } from '../lib/themes';

interface MonthlyCalendarViewProps {
  reminders: ReminderItem[];
  monthDate: Date;
  selectedDateKey: string | null;
  todayDateKey: string;
  theme: ThemeDefinition;
  onChangeMonth: (nextMonth: Date) => void;
  onSelectDateKey: (dateKey: string | null) => void;
}

export function toLocalDateKey(dateOrIso: Date | string): string | null {
  const d = typeof dateOrIso === 'string' ? new Date(dateOrIso) : dateOrIso;
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toLocalMonthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatDateKeyLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const MonthlyCalendarView: React.FC<MonthlyCalendarViewProps> = ({
  reminders,
  monthDate,
  selectedDateKey,
  todayDateKey,
  theme,
  onChangeMonth,
  onSelectDateKey,
}) => {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const monthKey = toLocalMonthKey(monthDate);

  const monthLabel = monthDate.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  // Group reminders by local YYYY-MM-DD
  const remindersByDay = useMemo(() => {
    const map = new Map<string, ReminderItem[]>();
    for (const item of reminders) {
      const key = toLocalDateKey(item.snoozedUntil || item.triggerAt);
      if (!key) continue;
      const list = map.get(key);
      if (list) {
        list.push(item);
      } else {
        map.set(key, [item]);
      }
    }
    return map;
  }, [reminders]);

  const monthTotalCount = useMemo(() => {
    let count = 0;
    for (const [key, items] of remindersByDay.entries()) {
      if (key.startsWith(monthKey)) {
        count += items.length;
      }
    }
    return count;
  }, [remindersByDay, monthKey]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(year, month, 1);
    const startWeekday = firstOfMonth.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

    const cells: Array<{
      date: Date;
      dateKey: string;
      dayNumber: number;
      inCurrentMonth: boolean;
    }> = [];

    for (let i = 0; i < totalCells; i++) {
      const date = new Date(year, month, 1 - startWeekday + i);
      const dateKey = toLocalDateKey(date) || '';
      cells.push({
        date,
        dateKey,
        dayNumber: date.getDate(),
        inCurrentMonth: date.getMonth() === month,
      });
    }
    return cells;
  }, [year, month]);

  const selectedCount = selectedDateKey ? (remindersByDay.get(selectedDateKey)?.length ?? 0) : 0;

  const handlePrevMonth = () => {
    onChangeMonth(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    onChangeMonth(new Date(year, month + 1, 1));
  };

  const handleJumpToday = () => {
    const now = new Date();
    onChangeMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    onSelectDateKey(todayDateKey);
  };

  return (
    <div
      className={`mt-3 p-4 rounded-xl border ${theme.dividerClass} ${
        theme.isDark ? 'bg-[#0E141B]' : 'bg-black/[0.015]'
      }`}
      aria-label="Monthly calendar filter"
    >
      {/* Calendar Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <Calendar className={`w-4 h-4 shrink-0 ${theme.accentTextClass}`} aria-hidden="true" />
          <h3 className={`text-sm sm:text-base font-semibold ${theme.headingClass}`}>
            {monthLabel}
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleJumpToday}
            className={`px-2.5 py-1 text-xs font-medium whitespace-nowrap ${theme.secondaryButtonClass}`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className={`p-1.5 rounded-lg ${theme.secondaryButtonClass}`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className={`p-1.5 rounded-lg ${theme.secondaryButtonClass}`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1 pb-1.5 text-center">
        {WEEKDAY_HEADERS.map((day) => (
          <div
            key={day}
            className={`text-[11px] font-medium py-1 ${theme.mutedTextClass}`}
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Day Cells */}
      <div className="grid grid-cols-7 gap-1" role="grid" aria-label={`${monthLabel} reminders`}>
        {calendarCells.map((cell) => {
          const dayItems = remindersByDay.get(cell.dateKey) ?? [];
          const count = dayItems.length;
          const isSelected = selectedDateKey === cell.dateKey;
          const isToday = todayDateKey === cell.dateKey;
          const firstAccent = dayItems.find((r) => Boolean(r.accentColor))?.accentColor;

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => {
                if (!cell.inCurrentMonth) {
                  onChangeMonth(new Date(cell.date.getFullYear(), cell.date.getMonth(), 1));
                }
                onSelectDateKey(isSelected ? null : cell.dateKey);
              }}
              aria-pressed={isSelected}
              aria-label={`${formatDateKeyLabel(cell.dateKey)}${
                count > 0 ? `, ${count} upcoming reminder${count === 1 ? '' : 's'}` : ''
              }`}
              className={`min-h-[44px] sm:min-h-[48px] px-1 py-1.5 !rounded-lg border flex flex-col items-center justify-between transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current ${
                isSelected
                  ? `${theme.primaryButtonClass} border-transparent`
                  : isToday
                  ? `${theme.dividerClass} ${
                      theme.isDark ? 'bg-white/[0.06]' : 'bg-white'
                    } ring-1 ring-current/35`
                  : theme.isDark
                  ? 'border-transparent hover:border-white/15 hover:bg-white/[0.04]'
                  : 'border-transparent hover:border-black/10 hover:bg-white/80'
              } ${!cell.inCurrentMonth && !isSelected ? 'opacity-40' : ''}`}
            >
              <span
                className={`text-xs font-mono-tabular leading-none ${
                  isSelected
                    ? ''
                    : isToday
                    ? `font-bold ${theme.accentTextClass}`
                    : theme.bodyTextClass
                }`}
              >
                {cell.dayNumber}
              </span>

              {count > 0 ? (
                <div className="w-full flex flex-col items-center gap-0.5 mt-1">
                  <span
                    className={`text-[10px] font-mono-tabular font-semibold leading-none ${
                      isSelected ? 'opacity-95' : theme.accentTextClass
                    }`}
                  >
                    {count}
                  </span>
                  <span
                    className="h-0.5 w-4 rounded-full"
                    style={{
                      backgroundColor: isSelected
                        ? 'currentColor'
                        : firstAccent || 'currentColor',
                      opacity: isSelected ? 0.85 : firstAccent ? 0.9 : 0.45,
                    }}
                    aria-hidden="true"
                  />
                </div>
              ) : (
                <span className="h-3" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Filter Status Footer */}
      <div
        className={`mt-3 pt-2.5 border-t ${theme.dividerClass} flex flex-wrap items-center justify-between gap-2 text-xs`}
      >
        <span className={theme.mutedTextClass}>
          {selectedDateKey ? (
            <>
              Filtered to{' '}
              <strong className={`font-semibold ${theme.bodyTextClass}`}>
                {formatDateKeyLabel(selectedDateKey)}
              </strong>{' '}
              <span className="font-mono-tabular">
                ({selectedCount} upcoming)
              </span>
            </>
          ) : (
            <>
              Showing all{' '}
              <span className="font-mono-tabular font-semibold">{monthTotalCount}</span>{' '}
              upcoming reminder{monthTotalCount === 1 ? '' : 's'} in {monthLabel} · Tap a day to filter
            </>
          )}
        </span>

        {selectedDateKey && (
          <button
            type="button"
            onClick={() => onSelectDateKey(null)}
            className={`px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap ${theme.secondaryButtonClass}`}
          >
            <X className="w-3 h-3" />
            Show whole month
          </button>
        )}
      </div>
    </div>
  );
};
