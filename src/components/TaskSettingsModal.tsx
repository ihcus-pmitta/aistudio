import React, { useRef, useState } from 'react';
import { LocateFixed, MapPin, Play, Square, Upload, X } from 'lucide-react';
import {
  AlertKind,
  AudioTone,
  LocationTriggerMode,
  RecurrenceConfig,
  RecurrenceKind,
  ReminderCategory,
  ReminderItem,
  ReminderLocation,
  ToneCategory,
} from '../types';
import { BUILTIN_TONES, playTone, stopActiveTone } from '../lib/audioEngine';
import { formatCoordinates, getCurrentBrowserPosition } from '../lib/location';
import { ThemeDefinition } from '../lib/themes';
import { TaskAccentPicker } from './TaskAccentPicker';

interface TaskSettingsModalProps {
  reminder: ReminderItem | null;
  customTones: AudioTone[];
  categories?: ReminderCategory[];
  theme: ThemeDefinition;
  isCalendarConnected: boolean;
  onClose: () => void;
  onSave: (updated: ReminderItem, syncToCalendarNow: boolean) => void;
  onUploadTone: (file: File, category: ToneCategory) => Promise<AudioTone>;
}

const WEEKDAY_LABELS = [
  { idx: 0, label: 'S' },
  { idx: 1, label: 'M' },
  { idx: 2, label: 'T' },
  { idx: 3, label: 'W' },
  { idx: 4, label: 'T' },
  { idx: 5, label: 'F' },
  { idx: 6, label: 'S' },
];

function toLocalDateTimeInputValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export const TaskSettingsModal: React.FC<TaskSettingsModalProps> = ({
  reminder,
  customTones,
  categories = [],
  theme,
  isCalendarConnected,
  onClose,
  onSave,
  onUploadTone,
}) => {
  const [title, setTitle] = useState(reminder?.title ?? '');
  const [dateTimeVal, setDateTimeVal] = useState(
    reminder ? toLocalDateTimeInputValue(reminder.triggerAt) : ''
  );
  const [durationMinutes, setDurationMinutes] = useState(reminder?.durationMinutes ?? 30);
  const [alertKind, setAlertKind] = useState<AlertKind>(reminder?.alertKind ?? 'alarm');
  const [categoryId, setCategoryId] = useState<string>(reminder?.categoryId ?? '');
  const [accentColor, setAccentColor] = useState<string>(reminder?.accentColor ?? '');
  const [recurrence, setRecurrence] = useState<RecurrenceConfig>(
    reminder?.recurrence ?? { kind: 'none' }
  );
  const [ringtoneId, setRingtoneId] = useState(reminder?.ringtoneId ?? 'device-default');
  const [notificationToneId, setNotificationToneId] = useState(
    reminder?.notificationToneId ?? 'device-default'
  );
  const [volume, setVolume] = useState(reminder?.volume ?? 0.85);
  const [vibrate, setVibrate] = useState(reminder?.vibrate ?? true);
  const [addToCalendar, setAddToCalendar] = useState(reminder?.addToCalendar ?? false);
  const [locationEnabled, setLocationEnabled] = useState(Boolean(reminder?.location));
  const [locationLabel, setLocationLabel] = useState(reminder?.location?.label ?? '');
  const [locationLat, setLocationLat] = useState(
    reminder?.location ? String(reminder.location.lat) : ''
  );
  const [locationLng, setLocationLng] = useState(
    reminder?.location ? String(reminder.location.lng) : ''
  );
  const [locationRadius, setLocationRadius] = useState(
    reminder?.location?.radiusMeters ?? 250
  );
  const [locationTriggerOn, setLocationTriggerOn] = useState<LocationTriggerMode>(
    reminder?.location?.triggerOn ?? 'arrive'
  );
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const uploadRef = useRef<HTMLInputElement | null>(null);
  const [uploadTarget, setUploadTarget] = useState<ToneCategory>('ringtone');

  if (!reminder) return null;

  const ringtoneOptions = [
    ...BUILTIN_TONES.filter(
      (t) => t.source === 'device-default' || t.availableInBoth || t.category === 'ringtone'
    ),
    ...customTones.filter((t) => t.category === 'ringtone'),
  ];

  const notificationOptions = [
    ...BUILTIN_TONES.filter(
      (t) => t.source === 'device-default' || t.availableInBoth || t.category === 'notification'
    ),
    ...customTones.filter((t) => t.category === 'notification'),
  ];

  const handleTogglePreview = async (toneId: string) => {
    if (previewingId === toneId) {
      stopActiveTone();
      setPreviewingId(null);
      return;
    }
    setPreviewingId(toneId);
    await playTone(toneId, {
      loop: false,
      volume,
      vibrate,
      notificationTitle: title || 'Reminder Preview',
      notificationBody: 'Tone preview',
      onEnded: () => setPreviewingId((cur) => (cur === toneId ? null : cur)),
    });
  };

  const handleInlineUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const saved = await onUploadTone(file, uploadTarget);
    if (uploadTarget === 'ringtone') {
      setRingtoneId(saved.id);
    } else {
      setNotificationToneId(saved.id);
    }
    if (uploadRef.current) uploadRef.current.value = '';
  };

  const toggleWeekday = (dayIdx: number) => {
    const current = recurrence.weekdays ?? [];
    const next = current.includes(dayIdx)
      ? current.filter((d) => d !== dayIdx)
      : [...current, dayIdx].sort((a, b) => a - b);
    setRecurrence({ ...recurrence, kind: 'weekly', weekdays: next });
  };

  const handleUseCurrentLocation = async () => {
    setLocationError(null);
    setIsLocating(true);
    try {
      const coords = await getCurrentBrowserPosition();
      setLocationLat(coords.lat.toFixed(6));
      setLocationLng(coords.lng.toFixed(6));
      if (!locationLabel.trim()) {
        setLocationLabel('Current Area');
      }
      setLocationEnabled(true);
    } catch (err) {
      setLocationError(err instanceof Error ? err.message : 'Could not fetch current location.');
    } finally {
      setIsLocating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    stopActiveTone();
    const parsedDate = dateTimeVal ? new Date(dateTimeVal) : new Date(reminder.triggerAt);
    const parsedLat = Number(locationLat);
    const parsedLng = Number(locationLng);
    let nextLocation: ReminderLocation | undefined = undefined;
    if (
      locationEnabled &&
      Number.isFinite(parsedLat) &&
      Number.isFinite(parsedLng) &&
      locationLat.trim() !== '' &&
      locationLng.trim() !== ''
    ) {
      nextLocation = {
        label: locationLabel.trim() || formatCoordinates(parsedLat, parsedLng),
        lat: parsedLat,
        lng: parsedLng,
        radiusMeters: Math.max(50, Number(locationRadius) || 250),
        triggerOn: locationTriggerOn,
        lastInside:
          reminder.location &&
          reminder.location.lat === parsedLat &&
          reminder.location.lng === parsedLng &&
          reminder.location.radiusMeters === locationRadius
            ? reminder.location.lastInside
            : undefined,
        triggeredAt: undefined,
      };
    }

    const updated: ReminderItem = {
      ...reminder,
      title: title.trim() || reminder.title,
      triggerAt: Number.isNaN(parsedDate.getTime())
        ? reminder.triggerAt
        : parsedDate.toISOString(),
      durationMinutes,
      alertKind,
      categoryId: categoryId || undefined,
      accentColor: accentColor || undefined,
      recurrence,
      ringtoneId,
      notificationToneId,
      volume,
      vibrate,
      addToCalendar,
      location: nextLocation,
    };
    const shouldSyncCalendar = addToCalendar && !reminder.calendarEventId;
    onSave(updated, shouldSyncCalendar);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-settings-title"
    >
      <div className={`w-full max-w-lg p-6 my-8 ${theme.panelClass}`}>
        <div className="flex items-center justify-between gap-4">
          <h3 id="task-settings-title" className={`text-xl font-semibold ${theme.headingClass}`}>
            Task Sound &amp; Alarm Settings
          </h3>
          <button
            type="button"
            onClick={() => {
              stopActiveTone();
              onClose();
            }}
            className={`p-1.5 rounded-lg hover:bg-black/5 cursor-pointer ${theme.mutedTextClass}`}
            aria-label="Close task settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Task Title */}
          <div>
            <label className={`block text-xs font-medium mb-1.5 ${theme.mutedTextClass}`}>
              Reminder
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className={`w-full px-3.5 py-2.5 text-sm ${theme.inputClass}`}
            />
          </div>

          {/* Date/Time & Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={`block text-xs font-medium mb-1.5 ${theme.mutedTextClass}`}>
                Date &amp; Time
              </label>
              <input
                type="datetime-local"
                value={dateTimeVal}
                onChange={(e) => setDateTimeVal(e.target.value)}
                className={`w-full px-3 py-2 text-sm font-mono-tabular ${theme.inputClass}`}
              />
            </div>

            <div>
              <label className={`block text-xs font-medium mb-1.5 ${theme.mutedTextClass}`}>
                Alert Behavior
              </label>
              <select
                value={alertKind}
                onChange={(e) => setAlertKind(e.target.value as AlertKind)}
                className={`w-full px-3 py-2 text-sm ${theme.inputClass}`}
              >
                <option value="alarm">Alarm (Continuous Ringtone)</option>
                <option value="notification">Notification (Single Ping)</option>
                <option value="calendar">Calendar Event Only</option>
              </select>
            </div>
          </div>

          {/* Category Selector */}
          {categories.length > 0 && (
            <div>
              <label className={`block text-xs font-medium mb-1.5 ${theme.mutedTextClass}`}>
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={`w-full px-3 py-2 text-sm ${theme.inputClass}`}
              >
                <option value="">No category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Task Accent Color */}
          <div className={`p-3.5 rounded-xl border ${theme.dividerClass}`}>
            <TaskAccentPicker value={accentColor} onChange={setAccentColor} theme={theme} />
          </div>

          {/* Recurring Alarm Rules */}
          <div className={`p-3.5 rounded-xl border ${theme.dividerClass}`}>
            <div className="flex items-center justify-between gap-2">
              <label className={`text-xs font-medium ${theme.bodyTextClass}`}>
                Recurring Alarm Schedule
              </label>
              <select
                value={recurrence.kind}
                onChange={(e) => {
                  const nextKind = e.target.value as RecurrenceKind;
                  if (nextKind === 'weekly') {
                    setRecurrence({
                      kind: 'weekly',
                      weekdays: recurrence.weekdays?.length
                        ? recurrence.weekdays
                        : [new Date(reminder.triggerAt).getDay()],
                    });
                  } else if (nextKind === 'interval') {
                    setRecurrence({
                      kind: 'interval',
                      intervalValue: recurrence.intervalValue || 1,
                      intervalUnit: recurrence.intervalUnit || 'hours',
                    });
                  } else {
                    setRecurrence({ kind: nextKind });
                  }
                }}
                className={`px-2.5 py-1.5 text-xs ${theme.inputClass}`}
              >
                <option value="none">One-time (No repeat)</option>
                <option value="daily">Every day</option>
                <option value="weekdays">Weekdays (Mon–Fri)</option>
                <option value="weekends">Weekends (Sat–Sun)</option>
                <option value="weekly">Custom days of week</option>
                <option value="interval">Every N minutes / hours</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            {recurrence.kind === 'weekly' && (
              <div className="mt-3 flex items-center gap-1.5">
                {WEEKDAY_LABELS.map((d) => {
                  const active = (recurrence.weekdays ?? []).includes(d.idx);
                  return (
                    <button
                      key={d.idx}
                      type="button"
                      onClick={() => toggleWeekday(d.idx)}
                      className={`w-8 h-8 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                        active ? theme.primaryButtonClass : theme.secondaryButtonClass
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            )}

            {recurrence.kind === 'interval' && (
              <div className="mt-3 flex items-center gap-2">
                <span className={`text-xs ${theme.mutedTextClass}`}>Repeat every</span>
                <input
                  type="number"
                  min={1}
                  max={720}
                  value={recurrence.intervalValue ?? 1}
                  onChange={(e) =>
                    setRecurrence({
                      ...recurrence,
                      intervalValue: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={`w-20 px-2.5 py-1 text-xs font-mono-tabular ${theme.inputClass}`}
                />
                <select
                  value={recurrence.intervalUnit ?? 'hours'}
                  onChange={(e) =>
                    setRecurrence({
                      ...recurrence,
                      intervalUnit: e.target.value as 'minutes' | 'hours',
                    })
                  }
                  className={`px-2.5 py-1 text-xs ${theme.inputClass}`}
                >
                  <option value="minutes">Minutes</option>
                  <option value="hours">Hours</option>
                </select>
              </div>
            )}
          </div>

          {/* Individual Task Ringtone & Notification Tone */}
          <div className="space-y-3">
            <input
              ref={uploadRef}
              type="file"
              accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac"
              onChange={handleInlineUpload}
              className="hidden"
            />

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={`text-xs font-medium ${theme.mutedTextClass}`}>
                  Task Ringtone (Alarms)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setUploadTarget('ringtone');
                    uploadRef.current?.click();
                  }}
                  className={`text-[11px] inline-flex items-center gap-1 hover:underline cursor-pointer ${theme.accentTextClass}`}
                >
                  <Upload className="w-3 h-3" />
                  Upload custom ringtone
                </button>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={ringtoneId}
                  onChange={(e) => setRingtoneId(e.target.value)}
                  className={`flex-1 px-3 py-2 text-sm ${theme.inputClass}`}
                >
                  {ringtoneOptions.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                      {t.source === 'custom' ? ' (Custom)' : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleTogglePreview(ringtoneId)}
                  className={`p-2.5 rounded-lg ${theme.secondaryButtonClass}`}
                  aria-label="Preview selected ringtone"
                >
                  {previewingId === ringtoneId ? (
                    <Square className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={`text-xs font-medium ${theme.mutedTextClass}`}>
                  Task Notification Tone (Gentle Alerts)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setUploadTarget('notification');
                    uploadRef.current?.click();
                  }}
                  className={`text-[11px] inline-flex items-center gap-1 hover:underline cursor-pointer ${theme.accentTextClass}`}
                >
                  <Upload className="w-3 h-3" />
                  Upload notification tone
                </button>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={notificationToneId}
                  onChange={(e) => setNotificationToneId(e.target.value)}
                  className={`flex-1 px-3 py-2 text-sm ${theme.inputClass}`}
                >
                  {notificationOptions.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                      {t.source === 'custom' ? ' (Custom)' : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleTogglePreview(notificationToneId)}
                  className={`p-2.5 rounded-lg ${theme.secondaryButtonClass}`}
                  aria-label="Preview selected notification tone"
                >
                  {previewingId === notificationToneId ? (
                    <Square className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Volume & Vibrate */}
            <div className="flex items-center justify-between gap-4 pt-1">
              <label className="flex items-center gap-2 text-xs flex-1">
                <span className={theme.mutedTextClass}>Volume</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="flex-1 accent-current"
                />
                <span className={`font-mono-tabular w-9 text-right ${theme.mutedTextClass}`}>
                  {Math.round(volume * 100)}%
                </span>
              </label>
              <label className={`flex items-center gap-2 text-xs cursor-pointer ${theme.bodyTextClass}`}>
                <input
                  type="checkbox"
                  checked={vibrate}
                  onChange={(e) => setVibrate(e.target.checked)}
                />
                Vibrate
              </label>
            </div>
          </div>

          {/* Optional Location / Geofence Alert */}
          <div className={`p-3.5 rounded-xl border ${theme.dividerClass} space-y-3`}>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div className="flex items-center gap-2">
                <MapPin className={`w-4 h-4 shrink-0 ${theme.accentTextClass}`} />
                <div>
                  <div className={`text-sm font-medium ${theme.bodyTextClass}`}>
                    Location Alert (Geofence)
                  </div>
                  <div className={`text-xs ${theme.mutedTextClass}`}>
                    Trigger when arriving at or leaving an area
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={locationEnabled}
                onChange={(e) => setLocationEnabled(e.target.checked)}
                className="w-4 h-4"
              />
            </label>

            {locationEnabled && (
              <div className="space-y-2.5 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={locationLabel}
                    onChange={(e) => setLocationLabel(e.target.value)}
                    placeholder="Area name (e.g. Home, Grocery store)"
                    className={`flex-1 min-w-[160px] px-3 py-1.5 text-xs ${theme.inputClass}`}
                  />
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    disabled={isLocating}
                    className={`px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 ${theme.secondaryButtonClass} whitespace-nowrap`}
                  >
                    <LocateFixed className="w-3.5 h-3.5" />
                    {isLocating ? 'Locating...' : 'Use Current Location'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className={`block text-[11px] mb-1 ${theme.mutedTextClass}`}>
                      Trigger On
                    </label>
                    <select
                      value={locationTriggerOn}
                      onChange={(e) => setLocationTriggerOn(e.target.value as LocationTriggerMode)}
                      className={`w-full px-2 py-1.5 text-xs ${theme.inputClass}`}
                    >
                      <option value="arrive">Arriving</option>
                      <option value="leave">Leaving</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block text-[11px] mb-1 ${theme.mutedTextClass}`}>
                      Radius
                    </label>
                    <select
                      value={locationRadius}
                      onChange={(e) => setLocationRadius(Number(e.target.value))}
                      className={`w-full px-2 py-1.5 text-xs ${theme.inputClass}`}
                    >
                      <option value={100}>100 m</option>
                      <option value={250}>250 m</option>
                      <option value={500}>500 m</option>
                      <option value={1000}>1 km</option>
                      <option value={2000}>2 km</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block text-[11px] mb-1 ${theme.mutedTextClass}`}>
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={locationLat}
                      onChange={(e) => setLocationLat(e.target.value)}
                      placeholder="37.7749"
                      className={`w-full px-2 py-1.5 text-xs font-mono-tabular ${theme.inputClass}`}
                    />
                  </div>

                  <div>
                    <label className={`block text-[11px] mb-1 ${theme.mutedTextClass}`}>
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={locationLng}
                      onChange={(e) => setLocationLng(e.target.value)}
                      placeholder="-122.4194"
                      className={`w-full px-2 py-1.5 text-xs font-mono-tabular ${theme.inputClass}`}
                    />
                  </div>
                </div>

                {locationError && <p className="text-xs text-red-500">{locationError}</p>}
              </div>
            )}
          </div>

          {/* Google Calendar Event Toggle */}
          <div className={`p-3.5 rounded-xl border ${theme.dividerClass} space-y-2.5`}>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className={`text-sm font-medium ${theme.bodyTextClass}`}>
                  Add to Google Calendar as an event
                </div>
                <div className={`text-xs ${theme.mutedTextClass}`}>
                  {reminder.calendarEventId
                    ? 'Already synced on your Google Calendar'
                    : isCalendarConnected
                    ? 'Creates an event on your primary calendar (asks confirmation first)'
                    : 'Connect Google Calendar to sync this reminder'}
                </div>
              </div>
              <input
                type="checkbox"
                checked={addToCalendar}
                disabled={Boolean(reminder.calendarEventId)}
                onChange={(e) => setAddToCalendar(e.target.checked)}
                className="w-4 h-4"
              />
            </label>

            {addToCalendar && (
              <div className="flex items-center gap-2">
                <span className={`text-xs ${theme.mutedTextClass}`}>Event duration:</span>
                <select
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className={`px-2.5 py-1 text-xs ${theme.inputClass}`}
                >
                  <option value={15}>15 min</option>
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>1 hour</option>
                  <option value={120}>2 hours</option>
                </select>
              </div>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                stopActiveTone();
                onClose();
              }}
              className={`px-4 py-2 text-sm font-medium ${theme.secondaryButtonClass}`}
            >
              Cancel
            </button>
            <button type="submit" className={`px-5 py-2 text-sm ${theme.primaryButtonClass}`}>
              Save Reminder
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
