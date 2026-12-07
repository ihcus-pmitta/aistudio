import { AudioTone, ReminderItem } from '../types';
import { getToneName } from './audioEngine';
import { formatRecurrenceSummary } from './recurrence';

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getBackupDateStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function escapeCsvCell(value: string | number | boolean | undefined): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRemindersToJson(reminders: ReminderItem[], customTones: AudioTone[]): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    count: reminders.length,
    reminders: reminders.map((r) => ({
      ...r,
      ringtoneName: getToneName(r.ringtoneId, customTones),
      notificationToneName: getToneName(r.notificationToneId, customTones),
      recurrenceSummary: formatRecurrenceSummary(r.recurrence),
    })),
  };

  triggerDownload(
    JSON.stringify(payload, null, 2),
    `reminder-notepad-backup-${getBackupDateStamp()}.json`,
    'application/json;charset=utf-8'
  );
}

export function exportRemindersToCsv(reminders: ReminderItem[], customTones: AudioTone[]): void {
  const headers = [
    'ID',
    'Title',
    'Scheduled At',
    'Duration (min)',
    'Alert Mode',
    'Recurrence',
    'Ringtone',
    'Notification Tone',
    'Volume',
    'Vibrate',
    'Added to Calendar',
    'Calendar Event ID',
    'Completed',
    'Original When',
    'Original What',
    'Created At',
  ];

  const rows = reminders.map((r) => [
    r.id,
    r.title,
    r.triggerAt,
    r.durationMinutes,
    r.alertKind,
    formatRecurrenceSummary(r.recurrence),
    getToneName(r.ringtoneId, customTones),
    getToneName(r.notificationToneId, customTones),
    Math.round(r.volume * 100) + '%',
    r.vibrate ? 'Yes' : 'No',
    r.addToCalendar || r.calendarEventId ? 'Yes' : 'No',
    r.calendarEventId ?? '',
    r.completed ? 'Yes' : 'No',
    r.originalWhen,
    r.originalWhat,
    r.createdAt,
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  triggerDownload(
    csvContent,
    `reminder-notepad-backup-${getBackupDateStamp()}.csv`,
    'text/csv;charset=utf-8'
  );
}

function formatIcsUtcTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(
    date.getUTCDate()
  )}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function exportCompletedRemindersToIcs(
  reminders: ReminderItem[],
  startDateStr?: string,
  endDateStr?: string
): number {
  const startMs = startDateStr
    ? new Date(`${startDateStr}T00:00:00`).getTime()
    : Number.NEGATIVE_INFINITY;
  const endMs = endDateStr
    ? new Date(`${endDateStr}T23:59:59.999`).getTime()
    : Number.POSITIVE_INFINITY;

  const matching = reminders.filter((r) => {
    if (!r.completed) return false;
    const refIso = r.completedAt || r.triggerAt;
    const refMs = new Date(refIso).getTime();
    if (Number.isNaN(refMs)) return false;
    return refMs >= startMs && refMs <= endMs;
  });

  if (matching.length === 0) {
    return 0;
  }

  const nowStamp = formatIcsUtcTimestamp(new Date());
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Reminder Notepad//Completed Export//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  for (const item of matching) {
    const start = new Date(item.triggerAt);
    const validStart = Number.isNaN(start.getTime()) ? new Date() : start;
    const durationMin = Math.max(5, item.durationMinutes || 30);
    const end = new Date(validStart.getTime() + durationMin * 60_000);

    const descParts = [
      item.completedAt ? `Completed: ${new Date(item.completedAt).toLocaleString()}` : 'Completed',
      item.originalWhen ? `When note: ${item.originalWhen}` : '',
      item.originalWhat ? `What note: ${item.originalWhat}` : '',
    ].filter(Boolean);

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${item.id}@remindernotepad.local`);
    lines.push(`DTSTAMP:${nowStamp}`);
    lines.push(`DTSTART:${formatIcsUtcTimestamp(validStart)}`);
    lines.push(`DTEND:${formatIcsUtcTimestamp(end)}`);
    lines.push(`SUMMARY:${escapeIcsText(item.title)}`);
    lines.push(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`);
    if (item.location?.label) {
      lines.push(`LOCATION:${escapeIcsText(item.location.label)}`);
    }
    lines.push('STATUS:CONFIRMED');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');

  const rangeLabel =
    startDateStr && endDateStr ? `${startDateStr}-to-${endDateStr}` : getBackupDateStamp();
  triggerDownload(
    lines.join('\r\n'),
    `completed-reminders-${rangeLabel}.ics`,
    'text/calendar;charset=utf-8'
  );

  return matching.length;
}
