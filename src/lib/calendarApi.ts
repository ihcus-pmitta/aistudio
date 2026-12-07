import { GoogleCalendarEventSummary, ReminderItem } from '../types';
import { getAccessToken } from './firebaseAuth';

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

function buildRRule(reminder: ReminderItem): string[] | undefined {
  const { recurrence } = reminder;
  switch (recurrence.kind) {
    case 'daily':
      return ['RRULE:FREQ=DAILY'];
    case 'weekdays':
      return ['RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR'];
    case 'weekends':
      return ['RRULE:FREQ=WEEKLY;BYDAY=SA,SU'];
    case 'weekly': {
      const dayMap = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
      const days = (recurrence.weekdays && recurrence.weekdays.length > 0
        ? recurrence.weekdays
        : [new Date(reminder.triggerAt).getDay()]
      )
        .map((d) => dayMap[d])
        .filter(Boolean);
      return [`RRULE:FREQ=WEEKLY;BYDAY=${days.join(',')}`];
    }
    case 'monthly':
      return ['RRULE:FREQ=MONTHLY'];
    default:
      return undefined;
  }
}

export async function listUpcomingCalendarEvents(maxResults = 10): Promise<GoogleCalendarEventSummary[]> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Calendar authentication required.');
  }

  const params = new URLSearchParams({
    timeMin: new Date().toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: String(maxResults),
  });

  const res = await fetch(`${CALENDAR_API_BASE}?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Calendar fetch failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const items = Array.isArray(data.items) ? data.items : [];
  return items.map((item: Record<string, unknown>) => {
    const startObj = (item.start as Record<string, string> | undefined) ?? {};
    const endObj = (item.end as Record<string, string> | undefined) ?? {};
    return {
      id: String(item.id ?? ''),
      summary: String(item.summary ?? 'Untitled event'),
      start: startObj.dateTime || startObj.date || '',
      end: endObj.dateTime || endObj.date || '',
      htmlLink: typeof item.htmlLink === 'string' ? item.htmlLink : undefined,
      description: typeof item.description === 'string' ? item.description : undefined,
    };
  });
}

export async function createCalendarEventFromReminder(
  reminder: ReminderItem
): Promise<{ id: string; htmlLink?: string }> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Please connect your Google Calendar first.');
  }

  const startDate = new Date(reminder.triggerAt);
  const endDate = new Date(startDate.getTime() + (reminder.durationMinutes || 30) * 60_000);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const recurrence = buildRRule(reminder);

  const usesDeviceDefault =
    reminder.alertKind === 'alarm'
      ? reminder.ringtoneId === 'device-default'
      : reminder.notificationToneId === 'device-default';

  const body: Record<string, unknown> = {
    summary: reminder.title,
    visibility: 'private',
    description: [
      reminder.originalWhen || reminder.originalWhat
        ? `Added from Reminder Notepad (${[reminder.originalWhen, reminder.originalWhat].filter(Boolean).join(' · ')})`
        : 'Added from Reminder Notepad',
      `Alert mode: ${reminder.alertKind}`,
    ].join('\n'),
    start: {
      dateTime: startDate.toISOString(),
      timeZone,
    },
    end: {
      dateTime: endDate.toISOString(),
      timeZone,
    },
    reminders: usesDeviceDefault
      ? { useDefault: true }
      : {
          useDefault: false,
          overrides: [{ method: 'popup', minutes: 0 }],
        },
  };

  if (recurrence) {
    body.recurrence = recurrence;
  }

  const res = await fetch(CALENDAR_API_BASE, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Could not create calendar event (${res.status}): ${errText}`);
  }

  const created = await res.json();
  return {
    id: String(created.id),
    htmlLink: typeof created.htmlLink === 'string' ? created.htmlLink : undefined,
  };
}

export async function updateCalendarEventTime(
  eventId: string,
  newStartIso: string,
  durationMinutes = 30
): Promise<void> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Please connect your Google Calendar first.');
  }

  const startDate = new Date(newStartIso);
  const endDate = new Date(startDate.getTime() + durationMinutes * 60_000);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  const res = await fetch(`${CALENDAR_API_BASE}/${encodeURIComponent(eventId)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      start: {
        dateTime: startDate.toISOString(),
        timeZone,
      },
      end: {
        dateTime: endDate.toISOString(),
        timeZone,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Could not update calendar event (${res.status}): ${errText}`);
  }
}

export async function deleteCalendarEventById(eventId: string): Promise<void> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Please connect your Google Calendar first.');
  }

  const res = await fetch(`${CALENDAR_API_BASE}/${encodeURIComponent(eventId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok && res.status !== 404 && res.status !== 410) {
    const errText = await res.text();
    throw new Error(`Could not delete calendar event (${res.status}): ${errText}`);
  }
}
