export type ThemeId =
  | 'botanical'
  | 'sakura'
  | 'art-deco'
  | 'cyberpunk'
  | 'monochrome'
  | 'plain-pink'
  | 'plain-green'
  | 'plain-blue';

export type AlertKind = 'alarm' | 'notification' | 'calendar';

export type RecurrenceKind =
  | 'none'
  | 'daily'
  | 'weekdays'
  | 'weekends'
  | 'weekly'
  | 'interval'
  | 'monthly';

export interface RecurrenceConfig {
  kind: RecurrenceKind;
  weekdays?: number[]; // 0 (Sun) - 6 (Sat)
  intervalValue?: number;
  intervalUnit?: 'minutes' | 'hours';
}

export type ToneCategory = 'ringtone' | 'notification';

export interface AudioTone {
  id: string;
  name: string;
  category: ToneCategory;
  source: 'device-default' | 'builtin' | 'custom';
  audioUrl?: string;
  availableInBoth?: boolean;
  description?: string;
  mimeType?: string;
  sizeBytes?: number;
  createdAt?: number;
}

export interface ReminderCategory {
  id: string;
  name: string;
  color: string;
}

export type LocationTriggerMode = 'arrive' | 'leave';

export interface ReminderLocation {
  label: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  triggerOn: LocationTriggerMode;
  lastInside?: boolean;
  triggeredAt?: string;
}

export interface ReminderItem {
  id: string;
  title: string;
  originalWhen: string;
  originalWhat: string;
  triggerAt: string; // ISO string
  durationMinutes: number;
  alertKind: AlertKind;
  categoryId?: string;
  accentColor?: string;
  recurrence: RecurrenceConfig;
  ringtoneId: string;
  notificationToneId: string;
  volume: number; // 0..1
  vibrate: boolean;
  addToCalendar: boolean;
  calendarEventId?: string;
  calendarHtmlLink?: string;
  location?: ReminderLocation;
  completed: boolean;
  completedAt?: string;
  archived?: boolean;
  archivedAt?: string;
  snoozedUntil?: string;
  lastTriggeredAt?: string;
  createdAt: string;
}

export interface GoogleCalendarEventSummary {
  id: string;
  summary: string;
  start: string;
  end: string;
  htmlLink?: string;
  description?: string;
}

export interface ConfirmDialogState {
  title: string;
  description: string;
  details?: string[];
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void> | void;
}
