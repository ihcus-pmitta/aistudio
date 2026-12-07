import { RecurrenceConfig } from '../types';

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatTriggerDisplay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unscheduled';

  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow =
    date.getFullYear() === tomorrow.getFullYear() &&
    date.getMonth() === tomorrow.getMonth() &&
    date.getDate() === tomorrow.getDate();

  const timeStr = date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  if (isToday) return `Today, ${timeStr}`;
  if (isTomorrow) return `Tomorrow, ${timeStr}`;

  const datePart = date.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  return `${datePart}, ${timeStr}`;
}

export function formatRelativeCountdown(iso: string, nowMs = Date.now()): string {
  const targetMs = new Date(iso).getTime();
  if (Number.isNaN(targetMs)) return '';
  const diffMs = targetMs - nowMs;

  if (diffMs <= 0) {
    const overdueMin = Math.floor(Math.abs(diffMs) / 60_000);
    if (overdueMin < 1) return 'Due now';
    if (overdueMin < 60) return `${overdueMin}m ago`;
    const overdueHr = Math.floor(overdueMin / 60);
    if (overdueHr < 24) return `${overdueHr}h ago`;
    return `${Math.floor(overdueHr / 24)}d ago`;
  }

  const totalSec = Math.floor(diffMs / 1000);
  if (totalSec < 60) return `in ${totalSec}s`;
  const totalMin = Math.floor(totalSec / 60);
  if (totalMin < 60) return `in ${totalMin}m`;
  const totalHr = Math.floor(totalMin / 60);
  const remMin = totalMin % 60;
  if (totalHr < 24) return remMin > 0 ? `in ${totalHr}h ${remMin}m` : `in ${totalHr}h`;
  const days = Math.floor(totalHr / 24);
  return `in ${days}d`;
}

export function formatRecurrenceSummary(recurrence: RecurrenceConfig): string {
  switch (recurrence.kind) {
    case 'none':
      return 'Once';
    case 'daily':
      return 'Every day';
    case 'weekdays':
      return 'Mon–Fri';
    case 'weekends':
      return 'Sat–Sun';
    case 'weekly': {
      const days = (recurrence.weekdays ?? []).slice().sort((a, b) => a - b);
      if (days.length === 0) return 'Weekly';
      return `Every ${days.map((d) => SHORT_DAYS[d]).join(', ')}`;
    }
    case 'interval': {
      const val = recurrence.intervalValue || 1;
      const unit = recurrence.intervalUnit || 'hours';
      const label = val === 1 ? unit.slice(0, -1) : unit;
      return `Every ${val} ${label}`;
    }
    case 'monthly':
      return 'Monthly';
    default:
      return 'Once';
  }
}

export function computeNextOccurrence(currentIso: string, recurrence: RecurrenceConfig): string | null {
  if (recurrence.kind === 'none') return null;

  const base = new Date(currentIso);
  if (Number.isNaN(base.getTime())) return null;
  const now = new Date();

  if (recurrence.kind === 'interval') {
    const value = Math.max(1, recurrence.intervalValue || 1);
    const stepMs =
      recurrence.intervalUnit === 'minutes' ? value * 60_000 : value * 3_600_000;
    let nextMs = base.getTime() + stepMs;
    while (nextMs <= now.getTime()) {
      nextMs += stepMs;
    }
    return new Date(nextMs).toISOString();
  }

  const candidate = new Date(base);

  if (recurrence.kind === 'daily') {
    do {
      candidate.setDate(candidate.getDate() + 1);
    } while (candidate.getTime() <= now.getTime());
    return candidate.toISOString();
  }

  if (recurrence.kind === 'weekdays') {
    do {
      candidate.setDate(candidate.getDate() + 1);
    } while (
      candidate.getDay() === 0 ||
      candidate.getDay() === 6 ||
      candidate.getTime() <= now.getTime()
    );
    return candidate.toISOString();
  }

  if (recurrence.kind === 'weekends') {
    do {
      candidate.setDate(candidate.getDate() + 1);
    } while (
      (candidate.getDay() !== 0 && candidate.getDay() !== 6) ||
      candidate.getTime() <= now.getTime()
    );
    return candidate.toISOString();
  }

  if (recurrence.kind === 'weekly') {
    const allowed =
      recurrence.weekdays && recurrence.weekdays.length > 0
        ? recurrence.weekdays
        : [base.getDay()];
    for (let i = 1; i <= 366; i++) {
      candidate.setDate(candidate.getDate() + 1);
      if (allowed.includes(candidate.getDay()) && candidate.getTime() > now.getTime()) {
        return candidate.toISOString();
      }
    }
    return candidate.toISOString();
  }

  if (recurrence.kind === 'monthly') {
    do {
      candidate.setMonth(candidate.getMonth() + 1);
    } while (candidate.getTime() <= now.getTime());
    return candidate.toISOString();
  }

  return null;
}

export function parseLocalWhenFallback(whenText: string, now = new Date()): Date {
  const lower = whenText.trim().toLowerCase();
  const result = new Date(now);

  // Check "in X min/hour"
  const inMinMatch = lower.match(/in\s+(\d+)\s*(m|min|mins|minute|minutes)\b/);
  if (inMinMatch) {
    result.setMinutes(result.getMinutes() + Number(inMinMatch[1]));
    result.setSeconds(0, 0);
    return result;
  }

  const inHrMatch = lower.match(/in\s+(\d+)\s*(h|hr|hrs|hour|hours)\b/);
  if (inHrMatch) {
    result.setHours(result.getHours() + Number(inHrMatch[1]));
    result.setSeconds(0, 0);
    return result;
  }

  // Extract explicit time like 7am, 1:30pm, 14:20
  let hours = 9;
  let minutes = 0;
  let foundTime = false;

  const ampmMatch = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  if (ampmMatch) {
    hours = Number(ampmMatch[1]);
    minutes = Number(ampmMatch[2] || 0);
    const meridiem = ampmMatch[3];
    if (meridiem === 'pm' && hours < 12) hours += 12;
    if (meridiem === 'am' && hours === 12) hours = 0;
    foundTime = true;
  } else {
    const h24Match = lower.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    if (h24Match) {
      hours = Number(h24Match[1]);
      minutes = Number(h24Match[2]);
      foundTime = true;
    }
  }

  if (lower.includes('tomorrow')) {
    result.setDate(result.getDate() + 1);
  } else {
    const dayNames = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const matchedDayIdx = dayNames.findIndex((d) => new RegExp(`\\b${d}`).test(lower));
    if (matchedDayIdx !== -1) {
      const currentDay = result.getDay();
      let delta = (matchedDayIdx - currentDay + 7) % 7;
      if (delta === 0) delta = 7;
      result.setDate(result.getDate() + delta);
    }
  }

  if (foundTime) {
    result.setHours(hours, minutes, 0, 0);
    if (result.getTime() <= now.getTime() && !lower.includes('tomorrow')) {
      result.setDate(result.getDate() + 1);
    }
  } else {
    result.setHours(result.getHours() + 1, 0, 0, 0);
  }

  return result;
}
