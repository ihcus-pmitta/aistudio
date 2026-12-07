import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CalendarClock, CalendarPlus, Copy } from 'lucide-react';
import { ReminderItem } from '../types';
import { ThemeDefinition } from '../lib/themes';

interface ReminderContextMenuProps {
  reminder: ReminderItem | null;
  position: { x: number; y: number } | null;
  theme: ThemeDefinition;
  openedAt: number;
  onClose: () => void;
  onDuplicate: (item: ReminderItem) => void;
  onRescheduleTomorrow: (item: ReminderItem) => void;
  onAddToCalendar: (item: ReminderItem) => void;
}

function formatTomorrowTimeHint(reminder: ReminderItem): string {
  const source = new Date(reminder.snoozedUntil || reminder.triggerAt);
  const hours = Number.isNaN(source.getTime()) ? 9 : source.getHours();
  const minutes = Number.isNaN(source.getTime()) ? 0 : source.getMinutes();
  const sample = new Date();
  sample.setHours(hours, minutes, 0, 0);
  return sample.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export const ReminderContextMenu: React.FC<ReminderContextMenuProps> = ({
  reminder,
  position,
  theme,
  openedAt,
  onClose,
  onDuplicate,
  onRescheduleTomorrow,
  onAddToCalendar,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ left: number; top: number }>({
    left: position?.x ?? 0,
    top: position?.y ?? 0,
  });

  useLayoutEffect(() => {
    if (!reminder || !position) return;

    const margin = 12;
    const rect = menuRef.current?.getBoundingClientRect();
    const width = rect?.width || 248;
    const height = rect?.height || 184;

    const maxLeft = Math.max(margin, window.innerWidth - width - margin);
    const maxTop = Math.max(margin, window.innerHeight - height - margin);

    const clampedLeft = Math.min(Math.max(margin, position.x), maxLeft);
    const clampedTop = Math.min(Math.max(margin, position.y), maxTop);

    setCoords({ left: clampedLeft, top: clampedTop });
  }, [reminder, position]);

  useEffect(() => {
    if (!reminder) return;

    const firstButton = menuRef.current?.querySelector<HTMLButtonElement>(
      'button[role="menuitem"]:not(:disabled)'
    );
    window.requestAnimationFrame(() => {
      firstButton?.focus();
    });

    const handlePointerDown = (event: PointerEvent) => {
      if (Date.now() - openedAt < 120) return;
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }

      if (!menuRef.current) return;
      const items = Array.from(
        menuRef.current.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]:not(:disabled)')
      );
      if (items.length === 0) return;

      const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        const nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % items.length;
        items[nextIdx]?.focus();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        const prevIdx = currentIdx <= 0 ? items.length - 1 : currentIdx - 1;
        items[prevIdx]?.focus();
      } else if (event.key === 'Home') {
        event.preventDefault();
        items[0]?.focus();
      } else if (event.key === 'End') {
        event.preventDefault();
        items[items.length - 1]?.focus();
      }
    };

    const handleScrollOrResize = () => {
      if (Date.now() - openedAt < 220) return;
      onClose();
    };

    window.addEventListener('pointerdown', handlePointerDown, true);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('scroll', handleScrollOrResize, { passive: true, capture: true });
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('scroll', handleScrollOrResize, { capture: true });
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [reminder, openedAt, onClose]);

  if (!reminder || !position) return null;

  const isSyncedToCalendar = Boolean(reminder.calendarEventId);
  const tomorrowTimeHint = formatTomorrowTimeHint(reminder);
  const itemHoverClass = theme.isDark
    ? 'hover:bg-white/10 focus-visible:bg-white/10'
    : 'hover:bg-black/5 focus-visible:bg-black/5';

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={`Quick actions for ${reminder.title}`}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        position: 'fixed',
        left: `${coords.left}px`,
        top: `${coords.top}px`,
        zIndex: 60,
      }}
      className={`min-w-[236px] max-w-[290px] overflow-hidden shadow-xl select-none ${theme.panelClass}`}
    >
      <div className={`px-3.5 py-2 border-b ${theme.dividerClass}`}>
        <p className={`text-xs font-medium truncate ${theme.mutedTextClass}`}>{reminder.title}</p>
      </div>

      <div className="py-1">
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onDuplicate(reminder);
            onClose();
          }}
          className={`w-full px-3.5 py-2.5 min-h-[42px] text-left text-xs font-medium flex items-center justify-between gap-3 transition-colors cursor-pointer outline-none ${theme.bodyTextClass} ${itemHoverClass}`}
        >
          <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
            <Copy className={`w-3.5 h-3.5 shrink-0 ${theme.accentTextClass}`} />
            <span>Duplicate</span>
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onRescheduleTomorrow(reminder);
            onClose();
          }}
          className={`w-full px-3.5 py-2.5 min-h-[42px] text-left text-xs font-medium flex items-center justify-between gap-3 transition-colors cursor-pointer outline-none ${theme.bodyTextClass} ${itemHoverClass}`}
        >
          <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
            <CalendarClock className={`w-3.5 h-3.5 shrink-0 ${theme.accentTextClass}`} />
            <span>Reschedule to Tomorrow</span>
          </span>
          <span className={`text-[11px] font-mono-tabular whitespace-nowrap ${theme.mutedTextClass}`}>
            {tomorrowTimeHint}
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          disabled={isSyncedToCalendar}
          aria-disabled={isSyncedToCalendar}
          onClick={() => {
            if (isSyncedToCalendar) return;
            onAddToCalendar(reminder);
            onClose();
          }}
          className={`w-full px-3.5 py-2.5 min-h-[42px] text-left text-xs font-medium flex items-center justify-between gap-3 transition-colors outline-none ${
            isSyncedToCalendar
              ? `${theme.mutedTextClass} opacity-60 cursor-not-allowed`
              : `${theme.bodyTextClass} ${itemHoverClass} cursor-pointer`
          }`}
        >
          <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
            <CalendarPlus className={`w-3.5 h-3.5 shrink-0 ${theme.accentTextClass}`} />
            <span>Add to Calendar</span>
          </span>
          {isSyncedToCalendar && (
            <span className={`text-[11px] whitespace-nowrap ${theme.mutedTextClass}`}>
              Synced
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
