import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlarmClock,
  Archive,
  ArchiveRestore,
  ArrowUpDown,
  Bell,
  Calendar,
  CalendarPlus,
  Check,
  CheckSquare,
  ChevronDown,
  Download,
  ExternalLink,
  LocateFixed,
  MapPin,
  Mic,
  Music,
  Play,
  Repeat,
  Search,
  SlidersHorizontal,
  Square,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  AlertKind,
  AudioTone,
  ConfirmDialogState,
  GoogleCalendarEventSummary,
  LocationTriggerMode,
  RecurrenceConfig,
  RecurrenceKind,
  ReminderCategory,
  ReminderItem,
  ReminderLocation,
  ThemeId,
  ToneCategory,
} from './types';
import {
  BUILTIN_TONES,
  DEVICE_DEFAULT_ID,
  deleteCustomTone,
  getToneName,
  listCustomTones,
  playTone,
  saveCustomToneFile,
  stopActiveTone,
  triggerDeviceNotification,
} from './lib/audioEngine';
import {
  createCalendarEventFromReminder,
  deleteCalendarEventById,
  listUpcomingCalendarEvents,
  updateCalendarEventTime,
} from './lib/calendarApi';
import { googleSignIn, initAuth, logout } from './lib/firebaseAuth';
import {
  computeNextOccurrence,
  formatRecurrenceSummary,
  formatRelativeCountdown,
  formatTriggerDisplay,
  parseLocalWhenFallback,
} from './lib/recurrence';
import {
  exportCompletedRemindersToIcs,
  exportRemindersToCsv,
  exportRemindersToJson,
} from './lib/exportReminders';
import {
  calculateDistanceMeters,
  formatCoordinates,
  formatDistanceMeters,
  getCurrentBrowserPosition,
} from './lib/location';
import { getTaskAccentStyle } from './lib/taskColors';
import { THEME_LIST, THEMES } from './lib/themes';
import {
  ArtDecoCornerFrame,
  ArtDecoHeaderOrnament,
  ComposerCornerBlossom,
  CyberpunkCornerFrame,
  CyberpunkHeaderOrnament,
  FloralVineDivider,
  MarginClimbingVine,
  NotepadSpiralHoles,
  SakuraBackdrop,
  SakuraBranchDivider,
  SakuraCornerBlossom,
} from './components/ThemeOrnaments';
import { SoundLibraryPanel } from './components/SoundLibraryPanel';
import { CalendarSyncPanel } from './components/CalendarSyncPanel';
import { TaskSettingsModal } from './components/TaskSettingsModal';
import { ConfirmationDialog } from './components/ConfirmationDialog';
import { ActiveAlarmBanner } from './components/ActiveAlarmBanner';
import {
  DEFAULT_SNOOZE_DURATIONS,
  SnoozeSettingsPanel,
} from './components/SnoozeSettingsPanel';
import { CategoryManagerModal } from './components/CategoryManagerModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ReminderContextMenu } from './components/ReminderContextMenu';
import { TaskAccentPicker } from './components/TaskAccentPicker';
import {
  MonthlyCalendarView,
  formatDateKeyLabel,
  toLocalDateKey,
  toLocalMonthKey,
} from './components/MonthlyCalendarView';

type ReminderSortOption = 'soonest' | 'recent' | 'alphabetical';

const STORAGE_REMINDERS_KEY = 'reminder_notepad_items_v1';
const STORAGE_THEME_KEY = 'reminder_notepad_theme_v1';
const STORAGE_DEFAULT_RINGTONE_KEY = 'reminder_notepad_default_ringtone_v1';
const STORAGE_DEFAULT_NOTIF_KEY = 'reminder_notepad_default_notif_v1';
const STORAGE_SNOOZE_DURATIONS_KEY = 'reminder_notepad_snooze_durations_v1';
const STORAGE_CATEGORIES_KEY = 'reminder_notepad_categories_v1';
const STORAGE_SORT_KEY = 'reminder_notepad_sort_v1';
const STORAGE_AUTO_ARCHIVE_HOURS_KEY = 'reminder_notepad_auto_archive_hours_v1';
const STORAGE_DESKTOP_NOTIFS_KEY = 'reminder_notepad_desktop_notifs_v1';

const AUTO_ARCHIVE_CHOICES = [
  { hours: 1, label: 'After 1 hour' },
  { hours: 24, label: 'After 24 hours' },
  { hours: 72, label: 'After 3 days' },
  { hours: 168, label: 'After 7 days' },
  { hours: 720, label: 'After 30 days' },
  { hours: 0, label: 'Manual only' },
] as const;

const DEFAULT_CATEGORIES: ReminderCategory[] = [
  { id: 'cat-errands', name: 'Errands', color: '#16A34A' },
  { id: 'cat-health', name: 'Health', color: '#D97706' },
  { id: 'cat-work', name: 'Work', color: '#2563EB' },
  { id: 'cat-personal', name: 'Personal', color: '#9D4E68' },
];

const WEEKDAY_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function getLocalDateInputValue(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function buildInitialReminders(): ReminderItem[] {
  const now = new Date();
  const sampleOne = new Date(now.getTime() + 2 * 3_600_000);
  sampleOne.setMinutes(30, 0, 0);

  const sampleTwo = new Date(now);
  sampleTwo.setDate(now.getDate() + 1);
  sampleTwo.setHours(7, 30, 0, 0);

  return [
    {
      id: 'sample-sephora',
      title: 'Sephora return',
      originalWhen: 'Today, on my way back',
      originalWhat: 'Sephora return',
      triggerAt: sampleOne.toISOString(),
      durationMinutes: 30,
      alertKind: 'calendar',
      categoryId: 'cat-errands',
      recurrence: { kind: 'none' },
      ringtoneId: DEVICE_DEFAULT_ID,
      notificationToneId: 'notif-dewdrop',
      volume: 0.85,
      vibrate: true,
      addToCalendar: false,
      completed: false,
      createdAt: now.toISOString(),
    },
    {
      id: 'sample-wakeup',
      title: 'Morning stretch & tea',
      originalWhen: 'Every weekday 7:30am',
      originalWhat: 'Morning stretch & tea',
      triggerAt: sampleTwo.toISOString(),
      durationMinutes: 15,
      alertKind: 'alarm',
      categoryId: 'cat-health',
      recurrence: { kind: 'weekdays' },
      ringtoneId: 'ring-morning-harp',
      notificationToneId: DEVICE_DEFAULT_ID,
      volume: 0.85,
      vibrate: true,
      addToCalendar: false,
      completed: false,
      createdAt: now.toISOString(),
    },
  ];
}

export default function App() {
  const [themeId, setThemeId] = useState<ThemeId>(() => {
    const saved = localStorage.getItem(STORAGE_THEME_KEY) as ThemeId | null;
    return saved && THEMES[saved] ? saved : 'botanical';
  });
  const theme = THEMES[themeId];

  const [reminders, setReminders] = useState<ReminderItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_REMINDERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore corrupt storage
    }
    return buildInitialReminders();
  });

  const [customTones, setCustomTones] = useState<AudioTone[]>([]);
  const [defaultRingtoneId, setDefaultRingtoneId] = useState<string>(
    () => localStorage.getItem(STORAGE_DEFAULT_RINGTONE_KEY) || DEVICE_DEFAULT_ID
  );
  const [defaultNotificationId, setDefaultNotificationId] = useState<string>(
    () => localStorage.getItem(STORAGE_DEFAULT_NOTIF_KEY) || DEVICE_DEFAULT_ID
  );
  const [snoozeDurations, setSnoozeDurations] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SNOOZE_DURATIONS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = parsed.filter((n) => typeof n === 'number' && n >= 1 && n <= 240);
          if (valid.length > 0) return valid;
        }
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_SNOOZE_DURATIONS;
  });
  const [categories, setCategories] = useState<ReminderCategory[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CATEGORIES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_CATEGORIES;
  });

  // Composer state
  const [whenInput, setWhenInput] = useState('');
  const [whatInput, setWhatInput] = useState('');
  const [composerAlertKind, setComposerAlertKind] = useState<AlertKind>('alarm');
  const [composerCategoryId, setComposerCategoryId] = useState<string>('');
  const [composerAccentColor, setComposerAccentColor] = useState<string>('');
  const [composerRecurrence, setComposerRecurrence] = useState<RecurrenceConfig>({ kind: 'none' });
  const [composerRingtoneId, setComposerRingtoneId] = useState<string>(defaultRingtoneId);
  const [composerNotifId, setComposerNotifId] = useState<string>(defaultNotificationId);
  const [composerAddToCalendar, setComposerAddToCalendar] = useState(false);
  const [composerLocationEnabled, setComposerLocationEnabled] = useState(false);
  const [composerLocationLabel, setComposerLocationLabel] = useState('');
  const [composerLocationLat, setComposerLocationLat] = useState('');
  const [composerLocationLng, setComposerLocationLng] = useState('');
  const [composerLocationRadius, setComposerLocationRadius] = useState(250);
  const [composerLocationTriggerOn, setComposerLocationTriggerOn] =
    useState<LocationTriggerMode>('arrive');
  const [isLocatingComposer, setIsLocatingComposer] = useState(false);
  const [composerLocationError, setComposerLocationError] = useState<string | null>(null);
  const [titleSuggestions, setTitleSuggestions] = useState<string[]>([]);
  const [isSuggestingTitles, setIsSuggestingTitles] = useState(false);
  const [isWhatFocused, setIsWhatFocused] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const [showComposerOptions, setShowComposerOptions] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [composerNotice, setComposerNotice] = useState<string | null>(null);

  // Voice note recording state
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [isTranscribingVoice, setIsTranscribingVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);

  // List & editing state
  const [filterTab, setFilterTab] = useState<
    'upcoming' | 'today' | 'calendar' | 'recurring' | 'done' | 'archive'
  >('upcoming');
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedCalendarDateKey, setSelectedCalendarDateKey] = useState<string | null>(null);
  const [autoArchiveHours, setAutoArchiveHours] = useState<number>(() => {
    const raw = localStorage.getItem(STORAGE_AUTO_ARCHIVE_HOURS_KEY);
    if (raw !== null) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed >= 0) return parsed;
    }
    return 168;
  });
  const [categoryFilterId, setCategoryFilterId] = useState<string>('');
  const [sortBy, setSortBy] = useState<ReminderSortOption>(() => {
    const saved = localStorage.getItem(STORAGE_SORT_KEY);
    if (saved === 'soonest' || saved === 'recent' || saved === 'alphabetical') {
      return saved;
    }
    return 'soonest';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<ReminderItem | null>(null);
  const [activeRinging, setActiveRinging] = useState<ReminderItem | null>(null);
  const [snoozePopoverItemId, setSnoozePopoverItemId] = useState<string | null>(null);
  const [showDoneIcsExport, setShowDoneIcsExport] = useState(false);
  const [icsStartDate, setIcsStartDate] = useState(() => getLocalDateInputValue(-30));
  const [icsEndDate, setIcsEndDate] = useState(() => getLocalDateInputValue(0));
  const [icsExportNotice, setIcsExportNotice] = useState<string | null>(null);
  const [completingIds, setCompletingIds] = useState<Record<string, true>>({});
  const completingTimersRef = useRef<Map<string, number>>(new Map());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const firedStampRef = useRef<Record<string, string>>({});
  const whenInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Notifications permission & preference
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [desktopNotificationsEnabled, setDesktopNotificationsEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_DESKTOP_NOTIFS_KEY);
    return saved === null ? true : saved === 'true';
  });

  // Google Calendar auth & events
  const [user, setUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [calendarEvents, setCalendarEvents] = useState<GoogleCalendarEventSummary[]>([]);
  const [calendarError, setCalendarError] = useState<string | null>(null);

  // Confirmation modal for Calendar mutations
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [isConfirmBusy, setIsConfirmBusy] = useState(false);
  const isConfirmBusyRef = useRef(isConfirmBusy);
  isConfirmBusyRef.current = isConfirmBusy;

  // PWA home-screen shortcut / quick-entry widget focus indicator
  const [isQuickWidgetFocused, setIsQuickWidgetFocused] = useState(false);
  const quickWidgetTimerRef = useRef<number | null>(null);

  // Reminder context menu (right-click & mobile long-press)
  const [contextMenu, setContextMenu] = useState<{
    reminder: ReminderItem;
    x: number;
    y: number;
    openedAt: number;
  } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const touchOriginRef = useRef<{ x: number; y: number; itemId: string } | null>(null);
  const longPressOpenedAtRef = useRef<number>(0);
  const suppressNextClickRef = useRef<boolean>(false);

  // Persist settings & reminders
  useEffect(() => {
    localStorage.setItem(STORAGE_THEME_KEY, themeId);
  }, [themeId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_REMINDERS_KEY, JSON.stringify(reminders));
  }, [reminders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_DEFAULT_RINGTONE_KEY, defaultRingtoneId);
  }, [defaultRingtoneId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_DEFAULT_NOTIF_KEY, defaultNotificationId);
  }, [defaultNotificationId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_SNOOZE_DURATIONS_KEY, JSON.stringify(snoozeDurations));
  }, [snoozeDurations]);

  useEffect(() => {
    localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem(STORAGE_SORT_KEY, sortBy);
  }, [sortBy]);

  useEffect(() => {
    localStorage.setItem(STORAGE_AUTO_ARCHIVE_HOURS_KEY, String(autoArchiveHours));
  }, [autoArchiveHours]);

  useEffect(() => {
    localStorage.setItem(STORAGE_DESKTOP_NOTIFS_KEY, String(desktopNotificationsEnabled));
  }, [desktopNotificationsEnabled]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const syncPermission = () => setNotificationPermission(Notification.permission);
    window.addEventListener('focus', syncPermission);
    document.addEventListener('visibilitychange', syncPermission);
    return () => {
      window.removeEventListener('focus', syncPermission);
      document.removeEventListener('visibilitychange', syncPermission);
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  // Automatically archive completed reminders after the configured period
  const currentMinuteBucket = Math.floor(nowMs / 60_000);
  useEffect(() => {
    if (autoArchiveHours <= 0) return;
    const cutoffMs = Date.now() - autoArchiveHours * 3_600_000;
    let changed = false;
    const nowIso = new Date().toISOString();

    setReminders((prev) => {
      const next = prev.map((item) => {
        if (!item.completed || item.archived) return item;
        const completedRef = item.completedAt || item.lastTriggeredAt || item.createdAt;
        const completedMs = new Date(completedRef).getTime();
        if (!Number.isNaN(completedMs) && completedMs <= cutoffMs) {
          changed = true;
          return {
            ...item,
            archived: true,
            archivedAt: item.archivedAt || nowIso,
          };
        }
        return item;
      });
      return changed ? next : prev;
    });
  }, [autoArchiveHours, currentMinuteBucket, reminders.length]);

  const handleShortcutAction = useCallback((action: string, when?: string, what?: string) => {
    if (action === 'today') {
      setFilterTab('today');
      setSelectedIds([]);
      return;
    }

    if (action === 'new-reminder') {
      setContextMenu(null);
      setConfirmDialog((prev) => (isConfirmBusyRef.current ? prev : null));
      setEditingReminder((prev) => {
        if (prev) stopActiveTone();
        return null;
      });
      setIsCategoryModalOpen(false);
      if (when) setWhenInput(when);
      if (what) setWhatInput(what);

      setIsQuickWidgetFocused(true);
      if (quickWidgetTimerRef.current) {
        window.clearTimeout(quickWidgetTimerRef.current);
      }
      quickWidgetTimerRef.current = window.setTimeout(() => {
        setIsQuickWidgetFocused(false);
        quickWidgetTimerRef.current = null;
      }, 2500);

      window.requestAnimationFrame(() => {
        whenInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        whenInputRef.current?.focus();
      });
    }
  }, []);

  // Listen for PWA Service Worker shortcut launches (?action=new-reminder, ?action=today, BroadcastChannel, SW messages)
  useEffect(() => {
    const consumeSearchShortcut = () => {
      const params = new URLSearchParams(window.location.search);
      const action = params.get('action');
      if (action === 'new-reminder' || action === 'today') {
        const when = params.get('when') ?? undefined;
        const what = params.get('what') ?? undefined;
        handleShortcutAction(action, when, what);
        params.delete('action');
        params.delete('when');
        params.delete('what');
        const nextSearch = params.toString();
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    };

    consumeSearchShortcut();

    const handlePopState = () => consumeSearchShortcut();
    window.addEventListener('popstate', handlePopState);

    const handleCustomShortcut = (event: Event) => {
      const detail = (
        event as CustomEvent<{ action?: string; when?: string; what?: string }>
      ).detail;
      if (detail?.action) {
        handleShortcutAction(detail.action, detail.when, detail.what);
      }
    };
    window.addEventListener('reminder-shortcut-action', handleCustomShortcut);

    const handleSwMessage = (event: MessageEvent) => {
      const data = event.data as
        | { type?: string; action?: string; when?: string; what?: string }
        | undefined;
      if (data?.type === 'PWA_SHORTCUT_ACTION' && data.action) {
        handleShortcutAction(data.action, data.when, data.what);
      }
    };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('reminder-notepad-shortcuts');
      channel.onmessage = (event: MessageEvent) => {
        const data = event.data as
          | { type?: string; action?: string; when?: string; what?: string }
          | undefined;
        if (data?.type === 'PWA_SHORTCUT_ACTION' && data.action) {
          handleShortcutAction(data.action, data.when, data.what);
        }
      };
    }

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('reminder-shortcut-action', handleCustomShortcut);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
      if (channel) {
        channel.close();
      }
      if (quickWidgetTimerRef.current) {
        window.clearTimeout(quickWidgetTimerRef.current);
      }
    };
  }, [handleShortcutAction]);

  // Global keyboard shortcuts: Ctrl/Cmd+N (composer), Ctrl/Cmd+S (search), Esc (close modals)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && !e.altKey && key === 'n') {
        e.preventDefault();
        setContextMenu(null);
        setSnoozePopoverItemId(null);
        if (!isConfirmBusy) {
          setConfirmDialog(null);
        }
        if (editingReminder) {
          stopActiveTone();
          setEditingReminder(null);
        }
        setIsCategoryModalOpen(false);
        window.requestAnimationFrame(() => {
          whenInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          whenInputRef.current?.focus();
        });
        return;
      }

      if (mod && !e.altKey && key === 's') {
        e.preventDefault();
        setContextMenu(null);
        setSnoozePopoverItemId(null);
        if (!isConfirmBusy) {
          setConfirmDialog(null);
        }
        if (editingReminder) {
          stopActiveTone();
          setEditingReminder(null);
        }
        setIsCategoryModalOpen(false);
        window.requestAnimationFrame(() => {
          searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        });
        return;
      }

      if (e.key === 'Escape') {
        if (snoozePopoverItemId) {
          e.preventDefault();
          setSnoozePopoverItemId(null);
          return;
        }
        if (contextMenu) {
          e.preventDefault();
          setContextMenu(null);
          return;
        }
        if (confirmDialog && !isConfirmBusy) {
          e.preventDefault();
          setConfirmDialog(null);
          return;
        }
        if (editingReminder) {
          e.preventDefault();
          stopActiveTone();
          setEditingReminder(null);
          return;
        }
        if (isCategoryModalOpen) {
          e.preventDefault();
          setIsCategoryModalOpen(false);
          return;
        }
        if (isSelectionMode) {
          e.preventDefault();
          setIsSelectionMode(false);
          setSelectedIds([]);
          return;
        }
        if (document.activeElement === searchInputRef.current) {
          e.preventDefault();
          if (searchQuery) {
            setSearchQuery('');
          } else {
            searchInputRef.current?.blur();
          }
          return;
        }
        if (showComposerOptions) {
          e.preventDefault();
          setShowComposerOptions(false);
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [
    snoozePopoverItemId,
    contextMenu,
    confirmDialog,
    isConfirmBusy,
    editingReminder,
    isCategoryModalOpen,
    isSelectionMode,
    searchQuery,
    showComposerOptions,
  ]);

  // Close custom snooze mini popover when clicking outside
  useEffect(() => {
    if (!snoozePopoverItemId) return;
    const handleOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-snooze-popover="true"]')) return;
      setSnoozePopoverItemId(null);
    };
    window.addEventListener('pointerdown', handleOutsidePointerDown, true);
    return () => window.removeEventListener('pointerdown', handleOutsidePointerDown, true);
  }, [snoozePopoverItemId]);

  // AI autocomplete suggestions analyzing previous task titles as user types in "What"
  const historicalTitles = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const item of reminders) {
      const clean = item.title.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(clean);
      }
    }
    return list;
  }, [reminders]);

  useEffect(() => {
    const query = whatInput.trim();
    if (!isWhatFocused || query.length < 2) {
      setTitleSuggestions([]);
      setIsSuggestingTitles(false);
      setActiveSuggestionIdx(-1);
      return;
    }

    const qLower = query.toLowerCase();
    const localMatches = historicalTitles
      .filter((t) => {
        const tl = t.toLowerCase();
        return tl !== qLower && (tl.startsWith(qLower) || tl.includes(qLower));
      })
      .slice(0, 3);
    setTitleSuggestions(localMatches);
    setActiveSuggestionIdx(-1);

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSuggestingTitles(true);
      try {
        const resp = await fetch('/api/suggest-titles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            query,
            historyTitles: historicalTitles.slice(0, 35),
          }),
        });
        if (!resp.ok) return;
        const data = await resp.json().catch(() => ({}));
        const aiItems: string[] = Array.isArray(data.suggestions) ? data.suggestions : [];
        const merged: string[] = [];
        const seen = new Set<string>();
        for (const candidate of [...localMatches, ...aiItems]) {
          if (typeof candidate !== 'string') continue;
          const clean = candidate.trim();
          if (!clean || clean.toLowerCase() === qLower) continue;
          const key = clean.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            merged.push(clean);
          }
          if (merged.length >= 4) break;
        }
        setTitleSuggestions(merged);
      } catch {
        // Ignore aborts or offline fallback cleanly (localMatches already shown)
      } finally {
        if (!controller.signal.aborted) {
          setIsSuggestingTitles(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [whatInput, isWhatFocused, historicalTitles]);

  // Load IndexedDB custom audio tones on mount
  useEffect(() => {
    listCustomTones().then(setCustomTones);
  }, []);

  const refreshCalendarEvents = useCallback(async () => {
    setIsLoadingEvents(true);
    setCalendarError(null);
    try {
      const items = await listUpcomingCalendarEvents(8);
      setCalendarEvents(items);
    } catch (err) {
      setCalendarError(err instanceof Error ? err.message : 'Unable to load calendar events.');
    } finally {
      setIsLoadingEvents(false);
    }
  }, []);

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (authedUser) => {
        setUser(authedUser);
        setNeedsAuth(false);
        refreshCalendarEvents();
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, [refreshCalendarEvents]);

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    setCalendarError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setNeedsAuth(false);
        await refreshCalendarEvents();
      }
    } catch (err) {
      setCalendarError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await logout();
    setUser(null);
    setNeedsAuth(true);
    setCalendarEvents([]);
  };

  const handleRequestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setNotificationPermission(perm);
    if (perm === 'granted') {
      setDesktopNotificationsEnabled(true);
      await triggerDeviceNotification(
        'Reminder Notepad',
        'Desktop notifications enabled — due reminders will alert you here.',
        { tag: 'reminder-notepad-welcome' }
      );
    }
  };

  const handleToggleDesktopNotifications = async (enabled: boolean) => {
    if (enabled && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        const perm = await Notification.requestPermission();
        setNotificationPermission(perm);
        if (perm !== 'granted') return;
      }
    }
    setDesktopNotificationsEnabled(enabled);
  };

  const handleTestDesktopNotification = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'default') {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
      if (perm !== 'granted') return;
    }
    if (Notification.permission !== 'granted') return;
    await triggerDeviceNotification(
      'Reminder Notepad · Test Alert',
      'Desktop notifications are active for your scheduled reminders.',
      {
        useDeviceDefaultSound: true,
        tag: 'reminder-notepad-test',
        data: { type: 'reminder-alert' },
      }
    );
  };

  // Live 1-second alarm & countdown tick
  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentMs = Date.now();
      setNowMs(currentMs);

      if (activeRinging) return;

      const dueItem = reminders.find((item) => {
        if (item.completed || item.alertKind === 'calendar') return false;
        const effectiveIso = item.snoozedUntil || item.triggerAt;
        const targetMs = new Date(effectiveIso).getTime();
        if (Number.isNaN(targetMs)) return false;
        const stampKey = `${item.id}:${effectiveIso}`;
        if (firedStampRef.current[item.id] === stampKey) return false;
        // Fire if due within the last 60 seconds
        return targetMs <= currentMs && currentMs - targetMs < 60_000;
      });

      if (dueItem) {
        const effectiveIso = dueItem.snoozedUntil || dueItem.triggerAt;
        firedStampRef.current[dueItem.id] = `${dueItem.id}:${effectiveIso}`;
        setActiveRinging(dueItem);
        const toneToPlay =
          dueItem.alertKind === 'alarm' ? dueItem.ringtoneId : dueItem.notificationToneId;
        const shouldSendDesktopNotif =
          desktopNotificationsEnabled && notificationPermission === 'granted';

        if (shouldSendDesktopNotif) {
          const kindLabel = dueItem.alertKind === 'alarm' ? 'Alarm' : 'Notification';
          const categoryLabel = dueItem.categoryId
            ? categories.find((c) => c.id === dueItem.categoryId)?.name
            : undefined;
          const bodyParts = [
            kindLabel,
            categoryLabel,
            `Due ${formatTriggerDisplay(effectiveIso)}`,
          ].filter(Boolean);

          void triggerDeviceNotification(dueItem.title, bodyParts.join(' · '), {
            useDeviceDefaultSound: toneToPlay === DEVICE_DEFAULT_ID,
            tag: `reminder-${dueItem.id}`,
            requireInteraction: dueItem.alertKind === 'alarm',
            data: { type: 'reminder-alert', reminderId: dueItem.id },
          });
        }

        void playTone(toneToPlay, {
          loop: dueItem.alertKind === 'alarm',
          volume: dueItem.volume,
          vibrate: dueItem.vibrate,
          notificationTitle: dueItem.title,
          notificationBody: `Scheduled for ${formatTriggerDisplay(effectiveIso)}`,
          skipNotification: shouldSendDesktopNotif,
        });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [reminders, activeRinging, desktopNotificationsEnabled, notificationPermission, categories]);

  // Geolocation geofence watcher for active location-attached reminders
  const hasActiveLocationReminders = useMemo(
    () => reminders.some((r) => !r.completed && !r.archived && Boolean(r.location)),
    [reminders]
  );

  useEffect(() => {
    if (!hasActiveLocationReminders) return;
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const triggeredItems: ReminderItem[] = [];
        const nowIso = new Date().toISOString();

        setReminders((prev) => {
          let changed = false;
          const next = prev.map((item) => {
            if (item.completed || item.archived || !item.location) return item;
            const distance = calculateDistanceMeters(
              latitude,
              longitude,
              item.location.lat,
              item.location.lng
            );
            const isInside = distance <= item.location.radiusMeters;
            const wasInside = item.location.lastInside;

            const shouldTrigger =
              wasInside !== undefined &&
              !item.location.triggeredAt &&
              ((item.location.triggerOn === 'arrive' && !wasInside && isInside) ||
                (item.location.triggerOn === 'leave' && wasInside && !isInside));

            if (shouldTrigger) {
              changed = true;
              const updatedItem: ReminderItem = {
                ...item,
                location: {
                  ...item.location,
                  lastInside: isInside,
                  triggeredAt: nowIso,
                },
              };
              triggeredItems.push(updatedItem);
              return updatedItem;
            }

            if (wasInside !== isInside) {
              changed = true;
              return {
                ...item,
                location: {
                  ...item.location,
                  lastInside: isInside,
                },
              };
            }

            return item;
          });

          return changed ? next : prev;
        });

        if (triggeredItems.length > 0) {
          const first = triggeredItems[0];
          const toneToPlay =
            first.alertKind === 'alarm' ? first.ringtoneId : first.notificationToneId;
          const actionVerb = first.location?.triggerOn === 'leave' ? 'Left' : 'Arrived at';
          const locBody = `${actionVerb} ${first.location?.label || 'saved location'}`;

          setActiveRinging((current) => current ?? first);
          const shouldSendDesktopNotif =
            desktopNotificationsEnabled && notificationPermission === 'granted';

          if (shouldSendDesktopNotif) {
            void triggerDeviceNotification(first.title, locBody, {
              useDeviceDefaultSound: toneToPlay === DEVICE_DEFAULT_ID,
              tag: `reminder-loc-${first.id}`,
              requireInteraction: first.alertKind === 'alarm',
              data: { type: 'reminder-alert', reminderId: first.id },
            });
          }

          void playTone(toneToPlay, {
            loop: first.alertKind === 'alarm',
            volume: first.volume,
            vibrate: first.vibrate,
            notificationTitle: first.title,
            notificationBody: locBody,
            skipNotification: shouldSendDesktopNotif,
          });
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setComposerLocationError(
            'Location permission is denied — enable location access in browser settings for geofence alerts.'
          );
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 15_000,
        timeout: 15_000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [hasActiveLocationReminders, desktopNotificationsEnabled, notificationPermission]);

  const handleDismissAlarm = () => {
    stopActiveTone();
    if (!activeRinging) return;

    const targetId = activeRinging.id;
    setReminders((prev) =>
      prev.map((item) => {
        if (item.id !== targetId) return item;
        if (item.recurrence.kind !== 'none') {
          const nextIso = computeNextOccurrence(item.triggerAt, item.recurrence);
          return {
            ...item,
            triggerAt: nextIso || item.triggerAt,
            snoozedUntil: undefined,
            lastTriggeredAt: new Date().toISOString(),
          };
        }
        return {
          ...item,
          completed: true,
          completedAt: new Date().toISOString(),
          archived: false,
          archivedAt: undefined,
          snoozedUntil: undefined,
          lastTriggeredAt: new Date().toISOString(),
        };
      })
    );
    setActiveRinging(null);
  };

  const handleSnoozeAlarm = (minutes: number) => {
    stopActiveTone();
    if (!activeRinging) return;
    const snoozeIso = new Date(Date.now() + minutes * 60_000).toISOString();
    const targetId = activeRinging.id;
    setReminders((prev) =>
      prev.map((item) =>
        item.id === targetId ? { ...item, snoozedUntil: snoozeIso } : item
      )
    );
    setActiveRinging(null);
  };

  const handleUploadTone = async (file: File, category: ToneCategory): Promise<AudioTone> => {
    const saved = await saveCustomToneFile(file, category);
    setCustomTones((prev) => [saved, ...prev]);
    return saved;
  };

  const handleDeleteTone = async (id: string) => {
    await deleteCustomTone(id);
    setCustomTones((prev) => prev.filter((t) => t.id !== id));
    if (defaultRingtoneId === id) setDefaultRingtoneId(DEVICE_DEFAULT_ID);
    if (defaultNotificationId === id) setDefaultNotificationId(DEVICE_DEFAULT_ID);
    if (composerRingtoneId === id) setComposerRingtoneId(DEVICE_DEFAULT_ID);
    if (composerNotifId === id) setComposerNotifId(DEVICE_DEFAULT_ID);
  };

  const requestSyncReminderToCalendar = (reminder: ReminderItem) => {
    if (needsAuth || !user) {
      setConfirmDialog({
        title: 'Connect Google Calendar',
        description: `Sign in with Google to add "${reminder.title}" (${formatTriggerDisplay(
          reminder.triggerAt
        )}) to your primary Google Calendar.`,
        confirmLabel: 'Sign in with Google',
        onConfirm: async () => {
          setConfirmDialog(null);
          await handleGoogleSignIn();
        },
      });
      return;
    }

    setConfirmDialog({
      title: 'Add reminder to Google Calendar?',
      description: 'This will create an event on your primary Google Calendar.',
      details: [
        `Event: ${reminder.title}`,
        `When: ${formatTriggerDisplay(reminder.triggerAt)} (${reminder.durationMinutes} min)`,
        `Repeat: ${formatRecurrenceSummary(reminder.recurrence)}`,
      ],
      confirmLabel: 'Add to Calendar',
      onConfirm: async () => {
        const created = await createCalendarEventFromReminder(reminder);
        setReminders((prev) =>
          prev.map((r) =>
            r.id === reminder.id
              ? {
                  ...r,
                  addToCalendar: true,
                  calendarEventId: created.id,
                  calendarHtmlLink: created.htmlLink,
                }
              : r
          )
        );
        await refreshCalendarEvents();
      },
    });
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedWhat = whatInput.trim();
    const trimmedWhen = whenInput.trim();
    if (!trimmedWhat && !trimmedWhen) return;

    setIsAdding(true);
    setComposerNotice(null);

    let title = trimmedWhat || trimmedWhen;
    let triggerDate = parseLocalWhenFallback(trimmedWhen || 'in 1 hour');
    let parsedMode: AlertKind = composerAlertKind;
    let parsedRecurrence: RecurrenceConfig = composerRecurrence;
    let durationMinutes = 30;

    try {
      const resp = await fetch('/api/parse-reminder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          whenText: trimmedWhen,
          whatText: trimmedWhat,
          referenceIso: new Date().toISOString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });

      if (resp.ok) {
        const data = await resp.json();
        if (data.title) title = String(data.title);
        if (data.triggerAtIso) {
          const d = new Date(data.triggerAtIso);
          if (!Number.isNaN(d.getTime())) triggerDate = d;
        }
        if (
          !showComposerOptions &&
          (data.suggestedMode === 'alarm' ||
            data.suggestedMode === 'notification' ||
            data.suggestedMode === 'calendar')
        ) {
          parsedMode = data.suggestedMode;
        }
        if (composerRecurrence.kind === 'none' && data.recurrenceKind && data.recurrenceKind !== 'none') {
          parsedRecurrence = {
            kind: data.recurrenceKind as RecurrenceKind,
            weekdays: Array.isArray(data.weekdays) ? data.weekdays : undefined,
            intervalValue: typeof data.intervalValue === 'number' ? data.intervalValue : undefined,
            intervalUnit:
              data.intervalUnit === 'minutes' || data.intervalUnit === 'hours'
                ? data.intervalUnit
                : undefined,
          };
        }
        if (typeof data.durationMinutes === 'number' && data.durationMinutes > 0) {
          durationMinutes = data.durationMinutes;
        }
      } else {
        const errBody = await resp.json().catch(() => ({}));
        if (errBody?.error) {
          setComposerNotice(
            `${errBody.error} Scheduled with local time parsing—adjust exact time anytime via settings.`
          );
        }
      }
    } catch {
      setComposerNotice('Scheduled with local time parsing—adjust exact time anytime via settings.');
    }

    let attachedLocation: ReminderLocation | undefined = undefined;
    if (composerLocationEnabled) {
      const parsedLat = Number(composerLocationLat);
      const parsedLng = Number(composerLocationLng);
      if (
        Number.isFinite(parsedLat) &&
        Number.isFinite(parsedLng) &&
        composerLocationLat.trim() !== '' &&
        composerLocationLng.trim() !== ''
      ) {
        attachedLocation = {
          label: composerLocationLabel.trim() || formatCoordinates(parsedLat, parsedLng),
          lat: parsedLat,
          lng: parsedLng,
          radiusMeters: Math.max(50, Number(composerLocationRadius) || 250),
          triggerOn: composerLocationTriggerOn,
        };
      }
    }

    const newItem: ReminderItem = {
      id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      originalWhen: trimmedWhen,
      originalWhat: trimmedWhat,
      triggerAt: triggerDate.toISOString(),
      durationMinutes,
      alertKind: parsedMode,
      categoryId: composerCategoryId || undefined,
      accentColor: composerAccentColor || undefined,
      recurrence: parsedRecurrence,
      ringtoneId: composerRingtoneId || defaultRingtoneId,
      notificationToneId: composerNotifId || defaultNotificationId,
      volume: 0.85,
      vibrate: true,
      addToCalendar: composerAddToCalendar,
      location: attachedLocation,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    setReminders((prev) => [newItem, ...prev]);
    setWhenInput('');
    setWhatInput('');
    setTitleSuggestions([]);
    setActiveSuggestionIdx(-1);
    setComposerAccentColor('');
    setComposerRecurrence({ kind: 'none' });
    setComposerLocationEnabled(false);
    setComposerLocationLabel('');
    setComposerLocationLat('');
    setComposerLocationLng('');
    setComposerLocationError(null);
    setIsAdding(false);

    if (composerAddToCalendar) {
      requestSyncReminderToCalendar(newItem);
    }
  };

  const handleUseComposerLocation = async () => {
    setComposerLocationError(null);
    setIsLocatingComposer(true);
    try {
      const coords = await getCurrentBrowserPosition();
      setComposerLocationLat(coords.lat.toFixed(6));
      setComposerLocationLng(coords.lng.toFixed(6));
      if (!composerLocationLabel.trim()) {
        setComposerLocationLabel('Current Area');
      }
      setComposerLocationEnabled(true);
    } catch (err) {
      setComposerLocationError(
        err instanceof Error ? err.message : 'Could not fetch current location.'
      );
    } finally {
      setIsLocatingComposer(false);
    }
  };

  const cleanupVoiceRecordingResources = useCallback(() => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      cleanupVoiceRecordingResources();
    };
  }, [cleanupVoiceRecordingResources]);

  const transcribeRecordedBlob = async (blob: Blob, mimeType: string) => {
    setIsTranscribingVoice(true);
    setVoiceError(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          const commaIdx = result.indexOf(',');
          resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
        };
        reader.onerror = () => reject(new Error('Could not read recorded audio.'));
        reader.readAsDataURL(blob);
      });

      const resp = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64: base64, mimeType }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data?.error || 'Speech-to-text transcription failed.');
      }

      const transcript = typeof data.text === 'string' ? data.text.trim() : '';
      if (!transcript) {
        setVoiceError('No speech detected in the recording. Please try again.');
        return;
      }

      setWhatInput((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
    } catch (err) {
      setVoiceError(
        err instanceof Error ? err.message : 'Unable to transcribe your voice note.'
      );
    } finally {
      setIsTranscribingVoice(false);
    }
  };

  const handleToggleVoiceRecording = async () => {
    if (isRecordingVoice) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecordingVoice(false);
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setVoiceError('Voice recording is not supported in this browser.');
      return;
    }

    setVoiceError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const candidateTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const supportedType = candidateTypes.find((t) => MediaRecorder.isTypeSupported(t));
      const recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream);

      recordedChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || supportedType || 'audio/webm';
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        recordedChunksRef.current = [];
        cleanupVoiceRecordingResources();
        setIsRecordingVoice(false);
        setRecordingSeconds(0);
        if (blob.size > 0) {
          void transcribeRecordedBlob(blob, mimeType);
        }
      };

      recorder.start();
      setIsRecordingVoice(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((sec) => sec + 1);
      }, 1000);
    } catch (err) {
      cleanupVoiceRecordingResources();
      setIsRecordingVoice(false);
      setVoiceError(
        err instanceof Error
          ? err.message
          : 'Microphone access was denied or unavailable.'
      );
    }
  };

  const formatRecordingTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const handleSaveTaskSettings = (updated: ReminderItem, syncToCalendarNow: boolean) => {
    setReminders((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    setEditingReminder(null);
    if (syncToCalendarNow) {
      requestSyncReminderToCalendar(updated);
    }
  };

  const handleDeleteReminder = (item: ReminderItem) => {
    if (item.calendarEventId && !needsAuth && user) {
      setConfirmDialog({
        title: 'Remove reminder?',
        description:
          'This reminder is also on your Google Calendar. Would you like to delete the Google Calendar event too, or only remove it from your notepad?',
        details: [
          `Reminder: ${item.title}`,
          `Scheduled: ${formatTriggerDisplay(item.triggerAt)}`,
        ],
        confirmLabel: 'Delete from Calendar & Notepad',
        destructive: true,
        onConfirm: async () => {
          if (item.calendarEventId) {
            await deleteCalendarEventById(item.calendarEventId);
          }
          setReminders((prev) => prev.filter((r) => r.id !== item.id));
          await refreshCalendarEvents();
        },
      });
      return;
    }

    setReminders((prev) => prev.filter((r) => r.id !== item.id));
  };

  const toggleSelectionMode = () => {
    setIsSelectionMode((prev) => {
      if (prev) setSelectedIds([]);
      return !prev;
    });
  };

  const toggleSelectItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAllVisible = () => {
    const visibleIds = filteredReminders.map((r) => r.id);
    if (visibleIds.length === 0) return;
    const allVisibleSelected = visibleIds.every((id) => selectedIds.includes(id));
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleDeleteSelectedReminders = () => {
    const selectedSet = new Set(selectedIds);
    const itemsToDelete = reminders.filter((r) => selectedSet.has(r.id));
    if (itemsToDelete.length === 0) return;

    const syncedItems =
      !needsAuth && user ? itemsToDelete.filter((r) => Boolean(r.calendarEventId)) : [];

    const previewLines = itemsToDelete
      .slice(0, 5)
      .map((r) => `• ${r.title} (${formatTriggerDisplay(r.triggerAt)})`);
    if (itemsToDelete.length > 5) {
      previewLines.push(`…and ${itemsToDelete.length - 5} more`);
    }

    setConfirmDialog({
      title: `Delete ${itemsToDelete.length} selected reminder${
        itemsToDelete.length === 1 ? '' : 's'
      }?`,
      description:
        syncedItems.length > 0
          ? `${syncedItems.length} of the selected reminders are synced with Google Calendar and will also be deleted from your calendar.`
          : 'This will permanently remove the selected reminders from your notepad.',
      details: previewLines,
      confirmLabel:
        syncedItems.length > 0
          ? `Delete ${itemsToDelete.length} from Notepad & Calendar`
          : `Delete ${itemsToDelete.length} Reminder${itemsToDelete.length === 1 ? '' : 's'}`,
      destructive: true,
      onConfirm: async () => {
        for (const item of syncedItems) {
          if (item.calendarEventId) {
            await deleteCalendarEventById(item.calendarEventId);
          }
        }
        setReminders((prev) => prev.filter((r) => !selectedSet.has(r.id)));
        setSelectedIds([]);
        setIsSelectionMode(false);
        if (syncedItems.length > 0) {
          await refreshCalendarEvents();
        }
      },
    });
  };

  const handleImportCalendarEvent = (ev: GoogleCalendarEventSummary) => {
    const startIso = ev.start ? new Date(ev.start).toISOString() : new Date().toISOString();
    const existing = reminders.find((r) => r.calendarEventId === ev.id);
    if (existing) {
      setEditingReminder(existing);
      return;
    }

    const imported: ReminderItem = {
      id: `rem-cal-${Date.now()}`,
      title: ev.summary,
      originalWhen: formatTriggerDisplay(startIso),
      originalWhat: ev.summary,
      triggerAt: startIso,
      durationMinutes: 30,
      alertKind: 'alarm',
      recurrence: { kind: 'none' },
      ringtoneId: defaultRingtoneId,
      notificationToneId: defaultNotificationId,
      volume: 0.85,
      vibrate: true,
      addToCalendar: true,
      calendarEventId: ev.id,
      calendarHtmlLink: ev.htmlLink,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setReminders((prev) => [imported, ...prev]);
    setEditingReminder(imported);
  };

  useEffect(() => {
    const timers = completingTimersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    };
  }, []);

  const handleToggleComplete = (item: ReminderItem) => {
    const nowIso = new Date().toISOString();
    const nextCompleted = !item.completed;

    const existingTimer = completingTimersRef.current.get(item.id);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      completingTimersRef.current.delete(item.id);
    }

    if (nextCompleted) {
      setCompletingIds((prev) => ({ ...prev, [item.id]: true }));
      const timer = window.setTimeout(() => {
        completingTimersRef.current.delete(item.id);
        setCompletingIds((prev) => {
          if (!prev[item.id]) return prev;
          const copy = { ...prev };
          delete copy[item.id];
          return copy;
        });
      }, 540);
      completingTimersRef.current.set(item.id, timer);
    } else {
      setCompletingIds((prev) => {
        if (!prev[item.id]) return prev;
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
    }

    setReminders((prev) =>
      prev.map((r) => {
        if (r.id !== item.id) return r;
        const toggled = !r.completed;
        return {
          ...r,
          completed: toggled,
          completedAt: toggled ? nowIso : undefined,
          archived: toggled ? r.archived : false,
          archivedAt: toggled ? r.archivedAt : undefined,
        };
      })
    );
  };

  const handleArchiveReminder = (item: ReminderItem) => {
    const nowIso = new Date().toISOString();
    setReminders((prev) =>
      prev.map((r) =>
        r.id === item.id
          ? {
              ...r,
              completed: true,
              completedAt: r.completedAt || nowIso,
              archived: true,
              archivedAt: nowIso,
            }
          : r
      )
    );
  };

  const handleRestoreFromArchive = (item: ReminderItem) => {
    setReminders((prev) =>
      prev.map((r) =>
        r.id === item.id
          ? {
              ...r,
              archived: false,
              archivedAt: undefined,
              completedAt: r.completed ? new Date().toISOString() : undefined,
            }
          : r
      )
    );
  };

  const handleArchiveAllDone = () => {
    const nowIso = new Date().toISOString();
    setReminders((prev) =>
      prev.map((r) =>
        r.completed && !r.archived
          ? {
              ...r,
              completedAt: r.completedAt || nowIso,
              archived: true,
              archivedAt: nowIso,
            }
          : r
      )
    );
    setSelectedIds([]);
  };

  const handleClearArchive = () => {
    const archivedItems = reminders.filter((r) => r.archived);
    if (archivedItems.length === 0) return;

    const syncedItems = archivedItems.filter((r) => Boolean(r.calendarEventId));
    setConfirmDialog({
      title: `Clear ${archivedItems.length} archived reminder${archivedItems.length === 1 ? '' : 's'}?`,
      description:
        syncedItems.length > 0 && !needsAuth && user
          ? `${syncedItems.length} archived item${syncedItems.length === 1 ? ' is' : 's are'} linked to Google Calendar. Clearing removes them from Reminder Notepad only (Calendar events stay intact).`
          : 'Permanently remove all archived reminders from Reminder Notepad? This cannot be undone.',
      details: archivedItems.slice(0, 4).map((r) => r.title),
      confirmLabel: 'Clear Archive',
      destructive: true,
      onConfirm: () => {
        setReminders((prev) => prev.filter((r) => !r.archived));
        setSelectedIds([]);
      },
    });
  };

  const handleRescheduleReminder = (
    item: ReminderItem,
    offset: 'hour' | 'day' | 'week'
  ) => {
    const base = new Date(item.snoozedUntil || item.triggerAt);
    const next = Number.isNaN(base.getTime()) ? new Date() : new Date(base);
    if (offset === 'hour') {
      next.setHours(next.getHours() + 1);
    } else if (offset === 'day') {
      next.setDate(next.getDate() + 1);
    } else {
      next.setDate(next.getDate() + 7);
    }
    const nextIso = next.toISOString();

    if (item.calendarEventId && !needsAuth && user) {
      setConfirmDialog({
        title: 'Reschedule & update Google Calendar?',
        description:
          'This reminder is synced with Google Calendar. Confirm to update the event time on your calendar as well.',
        details: [
          `Reminder: ${item.title}`,
          `New time: ${formatTriggerDisplay(nextIso)}`,
        ],
        confirmLabel: 'Update Calendar & Notepad',
        onConfirm: async () => {
          await updateCalendarEventTime(
            item.calendarEventId!,
            nextIso,
            item.durationMinutes || 30
          );
          setReminders((prev) =>
            prev.map((r) =>
              r.id === item.id
                ? {
                    ...r,
                    triggerAt: nextIso,
                    snoozedUntil: undefined,
                    completed: false,
                    completedAt: undefined,
                    archived: false,
                    archivedAt: undefined,
                  }
                : r
            )
          );
          await refreshCalendarEvents();
        },
      });
      return;
    }

    setReminders((prev) =>
      prev.map((r) =>
        r.id === item.id
          ? {
              ...r,
              triggerAt: nextIso,
              snoozedUntil: undefined,
              completed: false,
              completedAt: undefined,
              archived: false,
              archivedAt: undefined,
            }
          : r
      )
    );
  };

  const handleRescheduleReminderMinutes = (item: ReminderItem, minutes: number) => {
    const base = new Date(item.snoozedUntil || item.triggerAt);
    const baseMs = Number.isNaN(base.getTime()) ? Date.now() : Math.max(Date.now(), base.getTime());
    const nextIso = new Date(baseMs + minutes * 60_000).toISOString();
    setSnoozePopoverItemId(null);

    if (item.calendarEventId && !needsAuth && user) {
      setConfirmDialog({
        title: 'Reschedule & update Google Calendar?',
        description:
          'This reminder is synced with Google Calendar. Confirm to update the event time on your calendar as well.',
        details: [
          `Reminder: ${item.title}`,
          `New time: ${formatTriggerDisplay(nextIso)}`,
        ],
        confirmLabel: 'Update Calendar & Notepad',
        onConfirm: async () => {
          await updateCalendarEventTime(
            item.calendarEventId!,
            nextIso,
            item.durationMinutes || 30
          );
          setReminders((prev) =>
            prev.map((r) =>
              r.id === item.id
                ? {
                    ...r,
                    triggerAt: nextIso,
                    snoozedUntil: undefined,
                    completed: false,
                    completedAt: undefined,
                    archived: false,
                    archivedAt: undefined,
                  }
                : r
            )
          );
          await refreshCalendarEvents();
        },
      });
      return;
    }

    setReminders((prev) =>
      prev.map((r) =>
        r.id === item.id
          ? {
              ...r,
              triggerAt: nextIso,
              snoozedUntil: undefined,
              completed: false,
              completedAt: undefined,
              archived: false,
              archivedAt: undefined,
            }
          : r
      )
    );
  };

  const handleExportDoneIcs = () => {
    const count = exportCompletedRemindersToIcs(reminders, icsStartDate, icsEndDate);
    if (count === 0) {
      setIcsExportNotice('No completed reminders found within the selected dates.');
    } else {
      setIcsExportNotice(
        `Downloaded .ics file with ${count} completed reminder${count === 1 ? '' : 's'}.`
      );
    }
  };

  const handleDuplicateReminder = (item: ReminderItem) => {
    const duplicateTitle = item.title.endsWith(' (copy)') ? item.title : `${item.title} (copy)`;
    const duplicate: ReminderItem = {
      ...item,
      id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: duplicateTitle,
      recurrence: {
        ...item.recurrence,
        weekdays: item.recurrence.weekdays ? [...item.recurrence.weekdays] : undefined,
      },
      location: item.location
        ? { ...item.location, lastInside: undefined, triggeredAt: undefined }
        : undefined,
      addToCalendar: false,
      calendarEventId: undefined,
      calendarHtmlLink: undefined,
      completed: false,
      completedAt: undefined,
      archived: false,
      archivedAt: undefined,
      snoozedUntil: undefined,
      lastTriggeredAt: undefined,
      createdAt: new Date().toISOString(),
    };

    setReminders((prev) => {
      const idx = prev.findIndex((r) => r.id === item.id);
      if (idx === -1) return [duplicate, ...prev];
      const next = [...prev];
      next.splice(idx + 1, 0, duplicate);
      return next;
    });

    if (filterTab === 'done' || filterTab === 'archive') {
      setFilterTab('upcoming');
    }
  };

  const handleRescheduleToTomorrow = (item: ReminderItem) => {
    const source = new Date(item.snoozedUntil || item.triggerAt);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (!Number.isNaN(source.getTime())) {
      tomorrow.setHours(source.getHours(), source.getMinutes(), 0, 0);
    } else {
      tomorrow.setHours(9, 0, 0, 0);
    }
    const nextIso = tomorrow.toISOString();

    if (item.calendarEventId && !needsAuth && user) {
      setConfirmDialog({
        title: 'Reschedule to tomorrow & update Google Calendar?',
        description:
          'This reminder is synced with Google Calendar. Confirm to update the event time on your calendar as well.',
        details: [
          `Reminder: ${item.title}`,
          `New time: ${formatTriggerDisplay(nextIso)}`,
        ],
        confirmLabel: 'Update Calendar & Notepad',
        onConfirm: async () => {
          await updateCalendarEventTime(
            item.calendarEventId!,
            nextIso,
            item.durationMinutes || 30
          );
          setReminders((prev) =>
            prev.map((r) =>
              r.id === item.id
                ? {
                    ...r,
                    triggerAt: nextIso,
                    snoozedUntil: undefined,
                    completed: false,
                    completedAt: undefined,
                    archived: false,
                    archivedAt: undefined,
                  }
                : r
            )
          );
          await refreshCalendarEvents();
        },
      });
      return;
    }

    setReminders((prev) =>
      prev.map((r) =>
        r.id === item.id
          ? {
              ...r,
              triggerAt: nextIso,
              snoozedUntil: undefined,
              completed: false,
              completedAt: undefined,
              archived: false,
              archivedAt: undefined,
            }
          : r
      )
    );
  };

  const handleConfirmExecute = async () => {
    if (!confirmDialog) return;
    setIsConfirmBusy(true);
    try {
      await confirmDialog.onConfirm();
      setConfirmDialog(null);
    } catch (err) {
      setCalendarError(err instanceof Error ? err.message : 'Calendar action failed.');
      setConfirmDialog(null);
    } finally {
      setIsConfirmBusy(false);
    }
  };

  const handleAddCategory = (name: string, color: string) => {
    const newCategory: ReminderCategory = {
      id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      color,
    };
    setCategories((prev) => [...prev, newCategory]);
  };

  const handleDeleteCategory = (id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
    setReminders((prev) =>
      prev.map((r) => (r.categoryId === id ? { ...r, categoryId: undefined } : r))
    );
    if (composerCategoryId === id) setComposerCategoryId('');
    if (categoryFilterId === id) setCategoryFilterId('');
  };

  const currentDateKey = new Date(nowMs).toDateString();
  const todayLocalDateKey = useMemo(() => toLocalDateKey(new Date(nowMs)) ?? '', [nowMs]);

  const calendarUpcomingReminders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return reminders.filter((r) => {
      if (r.completed || r.archived) return false;
      if (categoryFilterId && r.categoryId !== categoryFilterId) return false;
      if (!query) return true;
      const catName =
        (r.categoryId && categories.find((c) => c.id === r.categoryId)?.name) || '';
      return (
        r.title.toLowerCase().includes(query) ||
        r.originalWhat.toLowerCase().includes(query) ||
        r.originalWhen.toLowerCase().includes(query) ||
        catName.toLowerCase().includes(query)
      );
    });
  }, [reminders, searchQuery, categoryFilterId, categories]);

  const filteredReminders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const todayStart = new Date(currentDateKey);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(currentDateKey);
    todayEnd.setHours(23, 59, 59, 999);
    const todayStartMs = todayStart.getTime();
    const todayEndMs = todayEnd.getTime();
    const activeMonthKey = toLocalMonthKey(calendarMonth);

    return reminders
      .filter((r) => {
        const isAnimatingComplete = Boolean(completingIds[r.id]);
        if (filterTab === 'archive') {
          if (!r.archived) return false;
        } else if (filterTab === 'done') {
          if (!r.completed || r.archived) return false;
        } else if (filterTab === 'today') {
          if ((r.completed && !isAnimatingComplete) || r.archived) return false;
          const dueMs = new Date(r.snoozedUntil || r.triggerAt).getTime();
          if (Number.isNaN(dueMs) || dueMs < todayStartMs || dueMs > todayEndMs) {
            return false;
          }
        } else if (filterTab === 'calendar') {
          if ((r.completed && !isAnimatingComplete) || r.archived) return false;
          const itemDateKey = toLocalDateKey(r.snoozedUntil || r.triggerAt);
          if (!itemDateKey) return false;
          if (selectedCalendarDateKey) {
            if (itemDateKey !== selectedCalendarDateKey) return false;
          } else if (!itemDateKey.startsWith(activeMonthKey)) {
            return false;
          }
        } else if (filterTab === 'recurring') {
          if ((r.completed && !isAnimatingComplete) || r.archived || r.recurrence.kind === 'none') {
            return false;
          }
        } else if ((r.completed && !isAnimatingComplete) || r.archived) {
          return false;
        }

        if (categoryFilterId && r.categoryId !== categoryFilterId) {
          return false;
        }

        if (!query) return true;
        const catName =
          (r.categoryId && categories.find((c) => c.id === r.categoryId)?.name) || '';
        return (
          r.title.toLowerCase().includes(query) ||
          r.originalWhat.toLowerCase().includes(query) ||
          r.originalWhen.toLowerCase().includes(query) ||
          catName.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'recent') {
          const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          if (diff !== 0) return diff;
        } else if (sortBy === 'alphabetical') {
          const cmp = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
          if (cmp !== 0) return cmp;
        }
        const aDue = new Date(a.snoozedUntil || a.triggerAt).getTime();
        const bDue = new Date(b.snoozedUntil || b.triggerAt).getTime();
        return aDue - bDue;
      });
  }, [
    reminders,
    filterTab,
    searchQuery,
    categoryFilterId,
    sortBy,
    categories,
    currentDateKey,
    calendarMonth,
    selectedCalendarDateKey,
    completingIds,
  ]);

  const allRingtoneChoices = useMemo(
    () => [
      ...BUILTIN_TONES.filter(
        (t) => t.source === 'device-default' || t.availableInBoth || t.category === 'ringtone'
      ),
      ...customTones.filter((t) => t.category === 'ringtone'),
    ],
    [customTones]
  );

  const allNotifChoices = useMemo(
    () => [
      ...BUILTIN_TONES.filter(
        (t) => t.source === 'device-default' || t.availableInBoth || t.category === 'notification'
      ),
      ...customTones.filter((t) => t.category === 'notification'),
    ],
    [customTones]
  );

  const nextActiveAlarm = useMemo(
    () =>
      reminders
        .filter((r) => !r.completed && !r.archived && r.alertKind !== 'calendar')
        .sort((a, b) => new Date(a.triggerAt).getTime() - new Date(b.triggerAt).getTime())[0] ??
      null,
    [reminders]
  );

  const progressStats = useMemo(() => {
    const total = reminders.length;
    const completed = reminders.filter((r) => r.completed || r.archived).length;
    const pending = total - completed;
    const archived = reminders.filter((r) => Boolean(r.archived)).length;
    const doneVisible = reminders.filter((r) => r.completed && !r.archived).length;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, pending, archived, doneVisible, percent };
  }, [reminders]);

  const progressFillClass =
    themeId === 'art-deco'
      ? 'bg-[#D4AF37]'
      : themeId === 'cyberpunk'
      ? 'bg-[#00F0FF]'
      : themeId === 'sakura'
      ? 'bg-[#9E3F5E]'
      : themeId === 'monochrome'
      ? 'bg-[#0A0A0A]'
      : themeId === 'plain-pink'
      ? 'bg-[#8F4A62]'
      : themeId === 'plain-green'
      ? 'bg-[#396B4A]'
      : themeId === 'plain-blue'
      ? 'bg-[#365B88]'
      : 'bg-[#435B11]';

  return (
    <div
      className={`min-h-screen relative transition-colors duration-200 ${
        themeId === 'botanical'
          ? 'font-botanical'
          : themeId === 'cyberpunk'
          ? 'font-cyberpunk'
          : themeId === 'monochrome'
          ? 'font-dainty'
          : ''
      }`}
      style={{ background: theme.pageBackground }}
    >
      {theme.hasOrnaments === 'sakura' && <SakuraBackdrop />}

      {/* Clean 3-Zone Top Bar */}
      <header className={`relative z-20 border-b ${theme.dividerClass} backdrop-blur-xs`}>
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <span className={`text-xl font-bold whitespace-nowrap shrink-0 ${theme.headingClass}`}>
            Reminder Notepad
          </span>

          {/* Theme Switcher */}
          <nav
            aria-label="Notepad themes"
            className={`flex items-center gap-1 overflow-x-auto max-w-full ${theme.segmentTrackClass}`}
          >
            {THEME_LIST.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeId(t.id)}
                className={`px-3 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  themeId === t.id ? theme.activeSegmentClass : theme.inactiveSegmentClass
                }`}
              >
                {t.shortLabel}
              </button>
            ))}
          </nav>

          {/* Install / Next Alarm Summary */}
          <div className="flex items-center gap-3 shrink-0">
            <PWAInstallButton theme={theme} />
            <span className={`hidden lg:inline text-xs font-mono-tabular whitespace-nowrap ${theme.mutedTextClass}`}>
              {nextActiveAlarm
                ? `Next alarm ${formatRelativeCountdown(
                    nextActiveAlarm.snoozedUntil || nextActiveAlarm.triggerAt,
                    nowMs
                  )}`
                : 'No pending alarms'}
            </span>
          </div>
        </div>
      </header>

      {/* Main 2-Column Studio */}
      <main className="relative z-10 max-w-[1180px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Column: The Reminder Notepad */}
          <div className="lg:col-span-7">
            <div className={`relative overflow-hidden ${theme.sheetClass}`}>
              {theme.hasOrnaments === 'botanical' && <NotepadSpiralHoles />}
              {theme.hasOrnaments === 'art-deco' && <ArtDecoCornerFrame />}
              {theme.hasOrnaments === 'cyberpunk' && <CyberpunkCornerFrame />}

              <div className="px-5 sm:px-8 pt-6 pb-8">
                {/* Title & Divider */}
                <div className="text-left">
                  <h1 className={`text-3xl sm:text-4xl font-bold text-balance ${theme.headingClass}`}>
                    Reminder Notepad
                  </h1>
                  <p className={`mt-1.5 text-sm leading-relaxed max-w-xl ${theme.mutedTextClass}`}>
                    Jot a time and a what. Assign custom ringtones, recurring alarms, or send to
                    Google Calendar whenever you like.
                  </p>
                  {theme.hasOrnaments === 'botanical' && <FloralVineDivider />}
                  {theme.hasOrnaments === 'sakura' && <SakuraBranchDivider />}
                  {theme.hasOrnaments === 'art-deco' && <ArtDecoHeaderOrnament />}
                  {theme.hasOrnaments === 'cyberpunk' && <CyberpunkHeaderOrnament />}
                  {theme.hasOrnaments === 'none' && (
                    <div className={`mt-4 border-b ${theme.dividerClass}`} />
                  )}
                </div>

                {/* Quick-Add Composer */}
                <form
                  onSubmit={handleAddReminder}
                  className={`mt-5 p-5 relative transition-shadow duration-300 ${theme.composerClass} ${
                    isQuickWidgetFocused ? 'ring-2 ring-current/40 shadow-lg' : ''
                  }`}
                >
                  {theme.hasOrnaments === 'botanical' && (
                    <div className="absolute -top-4 right-3">
                      <ComposerCornerBlossom />
                    </div>
                  )}
                  {theme.hasOrnaments === 'sakura' && (
                    <div className="absolute -top-3.5 right-3">
                      <SakuraCornerBlossom />
                    </div>
                  )}
                  {isQuickWidgetFocused && (
                    <div
                      className={`mb-3 text-xs font-medium flex items-center justify-between gap-2 ${theme.composerLabelClass}`}
                    >
                      <span>Quick Entry Shortcut Ready</span>
                      <span className="font-mono-tabular text-[11px] opacity-80">Ctrl+N</span>
                    </div>
                  )}

                  <div className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="when-input"
                        className={`block text-xs mb-1.5 ${theme.composerLabelClass}`}
                      >
                        When
                      </label>
                      <input
                        ref={whenInputRef}
                        id="when-input"
                        type="text"
                        value={whenInput}
                        onChange={(e) => setWhenInput(e.target.value)}
                        placeholder="Tue 1:30pm, tomorrow 7am, in 20 min"
                        className={`w-full px-4 py-3 text-sm ${theme.inputClass}`}
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="what-input"
                          className={`block text-xs ${theme.composerLabelClass}`}
                        >
                          What
                        </label>
                        <button
                          type="button"
                          onClick={handleToggleVoiceRecording}
                          disabled={isTranscribingVoice}
                          className={`px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                            isRecordingVoice
                              ? 'bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors cursor-pointer'
                              : theme.secondaryButtonClass
                          } disabled:opacity-60`}
                        >
                          {isRecordingVoice ? (
                            <>
                              <Square className="w-3 h-3 fill-current" />
                              <span className="font-mono-tabular">
                                Stop ({formatRecordingTime(recordingSeconds)})
                              </span>
                            </>
                          ) : (
                            <>
                              <Mic className="w-3.5 h-3.5" />
                              <span>
                                {isTranscribingVoice ? 'Transcribing...' : 'Record Voice Note'}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          id="what-input"
                          type="text"
                          value={whatInput}
                          autoComplete="off"
                          aria-autocomplete="list"
                          aria-expanded={isWhatFocused && titleSuggestions.length > 0}
                          onFocus={() => setIsWhatFocused(true)}
                          onBlur={() => {
                            window.setTimeout(() => setIsWhatFocused(false), 120);
                          }}
                          onChange={(e) => setWhatInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (!isWhatFocused || titleSuggestions.length === 0) return;
                            if (e.key === 'ArrowDown') {
                              e.preventDefault();
                              setActiveSuggestionIdx((idx) => (idx + 1) % titleSuggestions.length);
                            } else if (e.key === 'ArrowUp') {
                              e.preventDefault();
                              setActiveSuggestionIdx((idx) =>
                                idx <= 0 ? titleSuggestions.length - 1 : idx - 1
                              );
                            } else if (e.key === 'Enter' && activeSuggestionIdx >= 0) {
                              e.preventDefault();
                              const picked = titleSuggestions[activeSuggestionIdx];
                              if (picked) {
                                setWhatInput(picked);
                                setTitleSuggestions([]);
                                setActiveSuggestionIdx(-1);
                              }
                            } else if (e.key === 'Escape') {
                              setTitleSuggestions([]);
                              setActiveSuggestionIdx(-1);
                            }
                          }}
                          placeholder="Sephora return, wake up, call Amma"
                          className={`w-full px-4 py-3 text-sm ${theme.inputClass}`}
                        />

                        {isWhatFocused && (titleSuggestions.length > 0 || isSuggestingTitles) && (
                          <div
                            role="listbox"
                            aria-label="Task title suggestions"
                            className={`absolute left-0 right-0 top-full mt-1.5 z-30 overflow-hidden shadow-lg ${theme.panelClass}`}
                          >
                            {titleSuggestions.length > 0 ? (
                              <div className="py-1">
                                <div
                                  className={`px-3 py-1 text-[11px] font-medium flex items-center justify-between ${theme.mutedTextClass}`}
                                >
                                  <span>Suggested from history</span>
                                  {isSuggestingTitles && <span>Refining...</span>}
                                </div>
                                {titleSuggestions.map((suggestion, idx) => (
                                  <button
                                    key={suggestion}
                                    type="button"
                                    role="option"
                                    aria-selected={idx === activeSuggestionIdx}
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      setWhatInput(suggestion);
                                      setTitleSuggestions([]);
                                      setActiveSuggestionIdx(-1);
                                    }}
                                    className={`w-full px-3.5 py-2 text-left text-xs font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                      idx === activeSuggestionIdx
                                        ? theme.isDark
                                          ? 'bg-white/15'
                                          : 'bg-black/[0.06]'
                                        : theme.isDark
                                        ? 'hover:bg-white/10'
                                        : 'hover:bg-black/5'
                                    } ${theme.bodyTextClass}`}
                                  >
                                    <span className="truncate">{suggestion}</span>
                                    <span className={`text-[11px] shrink-0 ${theme.mutedTextClass}`}>
                                      Use
                                    </span>
                                  </button>
                                ))}
                              </div>
                            ) : (
                              <div className={`px-3.5 py-2 text-xs ${theme.mutedTextClass}`}>
                                Finding matching task titles...
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      {voiceError && (
                        <p className="mt-1.5 text-xs text-red-500">{voiceError}</p>
                      )}
                    </div>

                    {/* Task Accent Color Selector */}
                    <div className="pt-0.5">
                      <TaskAccentPicker
                        value={composerAccentColor}
                        onChange={setComposerAccentColor}
                        theme={theme}
                        labelClassName={theme.composerLabelClass}
                      />
                    </div>

                    {/* Expandable Quick Ringtone / Recurrence / Calendar Controls */}
                    <div className="pt-0.5">
                      <button
                        type="button"
                        onClick={() => setShowComposerOptions((v) => !v)}
                        className={`text-xs font-medium inline-flex items-center gap-1.5 hover:underline cursor-pointer ${theme.composerLabelClass}`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        {showComposerOptions
                          ? 'Hide sound, repeat & calendar options'
                          : 'Set ringtone, recurring alarm & calendar sync'}
                      </button>

                      {showComposerOptions && (
                        <div
                          className={`mt-3 p-3.5 rounded-xl border ${theme.dividerClass} ${
                            theme.isDark ? 'bg-[#10171F]' : 'bg-white/85'
                          } space-y-3`}
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className={`block text-[11px] font-medium mb-1 ${theme.mutedTextClass}`}>
                                Alert Style
                              </label>
                              <select
                                value={composerAlertKind}
                                onChange={(e) => setComposerAlertKind(e.target.value as AlertKind)}
                                className={`w-full px-2.5 py-1.5 text-xs ${theme.inputClass}`}
                              >
                                <option value="alarm">Alarm (Loops Ringtone)</option>
                                <option value="notification">Notification (Single Ping)</option>
                                <option value="calendar">Calendar Event Only</option>
                              </select>
                            </div>

                            <div>
                              <label className={`block text-[11px] font-medium mb-1 ${theme.mutedTextClass}`}>
                                Repeat Schedule
                              </label>
                              <select
                                value={composerRecurrence.kind}
                                onChange={(e) => {
                                  const kind = e.target.value as RecurrenceKind;
                                  if (kind === 'weekly') {
                                    setComposerRecurrence({
                                      kind: 'weekly',
                                      weekdays: [new Date().getDay()],
                                    });
                                  } else if (kind === 'interval') {
                                    setComposerRecurrence({
                                      kind: 'interval',
                                      intervalValue: 30,
                                      intervalUnit: 'minutes',
                                    });
                                  } else {
                                    setComposerRecurrence({ kind });
                                  }
                                }}
                                className={`w-full px-2.5 py-1.5 text-xs ${theme.inputClass}`}
                              >
                                <option value="none">Once</option>
                                <option value="daily">Every day</option>
                                <option value="weekdays">Weekdays (Mon–Fri)</option>
                                <option value="weekends">Weekends (Sat–Sun)</option>
                                <option value="weekly">Specific weekdays</option>
                                <option value="interval">Every N min / hours</option>
                                <option value="monthly">Monthly</option>
                              </select>
                            </div>
                          </div>

                          {composerRecurrence.kind === 'weekly' && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {WEEKDAY_SHORT.map((lbl, idx) => {
                                const active = (composerRecurrence.weekdays ?? []).includes(idx);
                                return (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => {
                                      const cur = composerRecurrence.weekdays ?? [];
                                      const next = cur.includes(idx)
                                        ? cur.filter((d) => d !== idx)
                                        : [...cur, idx].sort((a, b) => a - b);
                                      setComposerRecurrence({ kind: 'weekly', weekdays: next });
                                    }}
                                    className={`w-7 h-7 rounded-full text-xs font-medium cursor-pointer ${
                                      active ? theme.primaryButtonClass : theme.secondaryButtonClass
                                    }`}
                                  >
                                    {lbl}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {composerRecurrence.kind === 'interval' && (
                            <div className="flex items-center gap-2">
                              <span className={`text-xs ${theme.mutedTextClass}`}>Every</span>
                              <input
                                type="number"
                                min={1}
                                max={720}
                                value={composerRecurrence.intervalValue ?? 30}
                                onChange={(e) =>
                                  setComposerRecurrence({
                                    ...composerRecurrence,
                                    intervalValue: Math.max(1, Number(e.target.value) || 1),
                                  })
                                }
                                className={`w-16 px-2 py-1 text-xs font-mono-tabular ${theme.inputClass}`}
                              />
                              <select
                                value={composerRecurrence.intervalUnit ?? 'minutes'}
                                onChange={(e) =>
                                  setComposerRecurrence({
                                    ...composerRecurrence,
                                    intervalUnit: e.target.value as 'minutes' | 'hours',
                                  })
                                }
                                className={`px-2 py-1 text-xs ${theme.inputClass}`}
                              >
                                <option value="minutes">Minutes</option>
                                <option value="hours">Hours</option>
                              </select>
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                              <label className={`block text-[11px] font-medium mb-1 ${theme.mutedTextClass}`}>
                                Ringtone (Alarms)
                              </label>
                              <select
                                value={composerRingtoneId}
                                onChange={(e) => setComposerRingtoneId(e.target.value)}
                                className={`w-full px-2.5 py-1.5 text-xs ${theme.inputClass}`}
                              >
                                {allRingtoneChoices.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    {t.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className={`block text-[11px] font-medium mb-1 ${theme.mutedTextClass}`}>
                                Notification Tone
                              </label>
                              <select
                                value={composerNotifId}
                                onChange={(e) => setComposerNotifId(e.target.value)}
                                className={`w-full px-2.5 py-1.5 text-xs ${theme.inputClass}`}
                              >
                                {allNotifChoices.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    {t.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className={`block text-[11px] font-medium mb-1 ${theme.mutedTextClass}`}>
                                Category Color Label
                              </label>
                              <select
                                value={composerCategoryId}
                                onChange={(e) => setComposerCategoryId(e.target.value)}
                                className={`w-full px-2.5 py-1.5 text-xs ${theme.inputClass}`}
                              >
                                <option value="">No category</option>
                                {categories.map((cat) => (
                                  <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {/* Optional Location Geofence in Composer */}
                          <div className={`pt-2 border-t ${theme.dividerClass} space-y-2`}>
                            <label className={`flex items-center justify-between gap-2 text-xs cursor-pointer ${theme.bodyTextClass}`}>
                              <span className="inline-flex items-center gap-1.5 font-medium">
                                <MapPin className={`w-3.5 h-3.5 ${theme.accentTextClass}`} />
                                Attach location alert (arrive / leave)
                              </span>
                              <input
                                type="checkbox"
                                checked={composerLocationEnabled}
                                onChange={(e) => setComposerLocationEnabled(e.target.checked)}
                              />
                            </label>

                            {composerLocationEnabled && (
                              <div className="space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <input
                                    type="text"
                                    value={composerLocationLabel}
                                    onChange={(e) => setComposerLocationLabel(e.target.value)}
                                    placeholder="Area name (e.g. Home, Office)"
                                    className={`flex-1 min-w-[140px] px-2.5 py-1.5 text-xs ${theme.inputClass}`}
                                  />
                                  <button
                                    type="button"
                                    onClick={handleUseComposerLocation}
                                    disabled={isLocatingComposer}
                                    className={`px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1 ${theme.secondaryButtonClass} whitespace-nowrap`}
                                  >
                                    <LocateFixed className="w-3.5 h-3.5" />
                                    {isLocatingComposer ? 'Locating...' : 'Use Current Location'}
                                  </button>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                  <select
                                    value={composerLocationTriggerOn}
                                    onChange={(e) =>
                                      setComposerLocationTriggerOn(
                                        e.target.value as LocationTriggerMode
                                      )
                                    }
                                    aria-label="Location trigger mode"
                                    className={`px-2 py-1.5 text-xs ${theme.inputClass}`}
                                  >
                                    <option value="arrive">On Arrive</option>
                                    <option value="leave">On Leave</option>
                                  </select>
                                  <select
                                    value={composerLocationRadius}
                                    onChange={(e) =>
                                      setComposerLocationRadius(Number(e.target.value))
                                    }
                                    aria-label="Location radius"
                                    className={`px-2 py-1.5 text-xs ${theme.inputClass}`}
                                  >
                                    <option value={100}>100 m</option>
                                    <option value={250}>250 m</option>
                                    <option value={500}>500 m</option>
                                    <option value={1000}>1 km</option>
                                  </select>
                                  <input
                                    type="number"
                                    step="any"
                                    value={composerLocationLat}
                                    onChange={(e) => setComposerLocationLat(e.target.value)}
                                    placeholder="Lat"
                                    aria-label="Latitude"
                                    className={`px-2 py-1.5 text-xs font-mono-tabular ${theme.inputClass}`}
                                  />
                                  <input
                                    type="number"
                                    step="any"
                                    value={composerLocationLng}
                                    onChange={(e) => setComposerLocationLng(e.target.value)}
                                    placeholder="Lng"
                                    aria-label="Longitude"
                                    className={`px-2 py-1.5 text-xs font-mono-tabular ${theme.inputClass}`}
                                  />
                                </div>
                                {composerLocationError && (
                                  <p className="text-xs text-red-500">{composerLocationError}</p>
                                )}
                              </div>
                            )}
                          </div>

                          <label className={`flex items-center gap-2 text-xs cursor-pointer ${theme.bodyTextClass}`}>
                            <input
                              type="checkbox"
                              checked={composerAddToCalendar}
                              onChange={(e) => setComposerAddToCalendar(e.target.checked)}
                            />
                            Also add this reminder to Google Calendar as an event
                          </label>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <button
                        type="submit"
                        disabled={isAdding || (!whenInput.trim() && !whatInput.trim())}
                        className={`px-6 py-2.5 text-sm ${theme.primaryButtonClass} disabled:opacity-50 whitespace-nowrap`}
                      >
                        {isAdding ? 'Scheduling...' : 'Add reminder'}
                      </button>

                      <label className={`flex items-center gap-2 text-xs cursor-pointer ${theme.composerLabelClass}`}>
                        <input
                          type="checkbox"
                          checked={composerAddToCalendar}
                          onChange={(e) => setComposerAddToCalendar(e.target.checked)}
                        />
                        Add to calendar
                      </label>
                    </div>

                    {composerNotice && (
                      <p className={`text-xs ${theme.mutedTextClass}`}>{composerNotice}</p>
                    )}
                  </div>
                </form>

                {/* Reminders List Section */}
                <div className="mt-7">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-dashed border-current/15">
                    <h2 className={`text-lg font-semibold ${theme.headingClass}`}>
                      Scheduled Lines
                    </h2>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className={`flex flex-wrap items-center gap-1 ${theme.segmentTrackClass}`}>
                        {(
                          [
                            { id: 'upcoming', label: 'Upcoming' },
                            { id: 'today', label: 'Today' },
                            { id: 'calendar', label: 'Calendar' },
                            { id: 'recurring', label: 'Recurring' },
                            { id: 'done', label: 'Done' },
                            { id: 'archive', label: 'Archive' },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setFilterTab(tab.id);
                              setSelectedIds([]);
                            }}
                            className={`px-3 py-1 text-xs transition-colors cursor-pointer whitespace-nowrap ${
                              filterTab === tab.id
                                ? theme.activeSegmentClass
                                : theme.inactiveSegmentClass
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsCategoryModalOpen(true)}
                        className={`px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${theme.secondaryButtonClass}`}
                      >
                        <Tag className="w-3.5 h-3.5" />
                        Categories
                      </button>

                      {reminders.length > 0 && (
                        <button
                          type="button"
                          onClick={toggleSelectionMode}
                          className={`px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                            isSelectionMode ? theme.primaryButtonClass : theme.secondaryButtonClass
                          }`}
                        >
                          <CheckSquare className="w-3.5 h-3.5" />
                          {isSelectionMode ? 'Done selecting' : 'Select'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Progress Summary Card */}
                  <div
                    className={`mt-4 p-4 rounded-xl border ${theme.dividerClass} ${
                      theme.isDark ? 'bg-[#0E141B]' : 'bg-black/[0.015]'
                    }`}
                    aria-label="Reminder completion summary"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-4">
                      <div>
                        <div className={`text-xs ${theme.mutedTextClass}`}>Completion</div>
                        <div className={`mt-0.5 text-2xl font-semibold font-mono-tabular ${theme.bodyTextClass}`}>
                          {progressStats.percent}%
                        </div>
                      </div>

                      <div className="flex items-baseline gap-6">
                        <div className="text-right">
                          <div className={`text-xs ${theme.mutedTextClass}`}>Pending</div>
                          <div className={`mt-0.5 text-xl font-semibold font-mono-tabular ${theme.bodyTextClass}`}>
                            {progressStats.pending}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-xs ${theme.mutedTextClass}`}>Done</div>
                          <div className={`mt-0.5 text-xl font-semibold font-mono-tabular ${theme.mutedTextClass}`}>
                            {progressStats.completed} / {progressStats.total}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`mt-3 h-2 w-full rounded-full overflow-hidden ${
                        theme.isDark ? 'bg-white/10' : 'bg-black/[0.07]'
                      }`}
                      role="progressbar"
                      aria-valuenow={progressStats.percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Completed reminders percentage"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${progressFillClass}`}
                        style={{ width: `${progressStats.percent}%` }}
                      />
                    </div>
                  </div>

                  {/* Search, Category Filter & Sort Row */}
                  <div className="mt-3 flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1 min-w-0">
                      <Search
                        className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${theme.mutedTextClass}`}
                        aria-hidden="true"
                      />
                      <input
                        ref={searchInputRef}
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search reminders by title, note, or category... (Ctrl+S)"
                        aria-label="Search scheduled reminders"
                        className={`w-full pl-10 pr-9 py-2 text-sm ${theme.inputClass}`}
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear search"
                          className={`p-1 rounded-md absolute right-2 top-1/2 -translate-y-1/2 hover:bg-black/5 cursor-pointer ${theme.mutedTextClass}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {categories.length > 0 && (
                      <select
                        value={categoryFilterId}
                        onChange={(e) => setCategoryFilterId(e.target.value)}
                        aria-label="Filter by category"
                        className={`px-3 py-2 text-sm sm:w-40 ${theme.inputClass}`}
                      >
                        <option value="">All categories</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="relative sm:w-48 shrink-0">
                      <ArrowUpDown
                        className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${theme.mutedTextClass}`}
                        aria-hidden="true"
                      />
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as ReminderSortOption)}
                        aria-label="Sort scheduled reminders"
                        className={`w-full pl-8 pr-3 py-2 text-sm ${theme.inputClass}`}
                      >
                        <option value="soonest">Sort: Soonest Due</option>
                        <option value="recent">Sort: Recently Created</option>
                        <option value="alphabetical">Sort: Alphabetical</option>
                      </select>
                    </div>
                  </div>

                  {/* Auto-Archive & Archive Controls Bar (shown on Done / Archive tabs) */}
                  {(filterTab === 'done' || filterTab === 'archive') && (
                    <div
                      className={`mt-3 px-3.5 py-2.5 rounded-xl border ${theme.dividerClass} ${
                        theme.isDark ? 'bg-[#0E141B]' : 'bg-black/[0.02]'
                      } flex flex-wrap items-center justify-between gap-2.5`}
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Archive className={`w-3.5 h-3.5 shrink-0 ${theme.mutedTextClass}`} />
                        <label
                          htmlFor="auto-archive-select"
                          className={`font-medium ${theme.mutedTextClass}`}
                        >
                          Auto-archive completed:
                        </label>
                        <select
                          id="auto-archive-select"
                          value={autoArchiveHours}
                          onChange={(e) => setAutoArchiveHours(Number(e.target.value))}
                          className={`px-2.5 py-1 text-xs ${theme.inputClass}`}
                        >
                          {AUTO_ARCHIVE_CHOICES.map((opt) => (
                            <option key={opt.hours} value={opt.hours}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {filterTab === 'done' && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowDoneIcsExport((v) => !v);
                              setIcsExportNotice(null);
                            }}
                            className={`px-3 py-1 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                              showDoneIcsExport
                                ? theme.primaryButtonClass
                                : theme.secondaryButtonClass
                            }`}
                          >
                            <Download className="w-3.5 h-3.5" />
                            Export .ics
                          </button>
                        )}
                        {filterTab === 'done' && progressStats.doneVisible > 0 && (
                          <button
                            type="button"
                            onClick={handleArchiveAllDone}
                            className={`px-3 py-1 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${theme.secondaryButtonClass}`}
                          >
                            <Archive className="w-3.5 h-3.5" />
                            Archive all done ({progressStats.doneVisible})
                          </button>
                        )}
                        {filterTab === 'archive' && progressStats.archived > 0 && (
                          <button
                            type="button"
                            onClick={handleClearArchive}
                            className="px-3 py-1 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Clear Archive ({progressStats.archived})
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {filterTab === 'done' && showDoneIcsExport && (
                    <div
                      className={`mt-2 px-3.5 py-3 rounded-xl border ${theme.dividerClass} ${
                        theme.isDark ? 'bg-[#0E141B]' : 'bg-black/[0.02]'
                      } space-y-2`}
                    >
                      <div className="flex flex-wrap items-end justify-between gap-2.5">
                        <div className="flex flex-wrap items-end gap-2.5">
                          <div>
                            <label
                              htmlFor="ics-start-date"
                              className={`block text-[11px] font-medium mb-1 ${theme.mutedTextClass}`}
                            >
                              From
                            </label>
                            <input
                              id="ics-start-date"
                              type="date"
                              value={icsStartDate}
                              onChange={(e) => {
                                setIcsStartDate(e.target.value);
                                setIcsExportNotice(null);
                              }}
                              className={`px-2.5 py-1 text-xs font-mono-tabular ${theme.inputClass}`}
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="ics-end-date"
                              className={`block text-[11px] font-medium mb-1 ${theme.mutedTextClass}`}
                            >
                              To
                            </label>
                            <input
                              id="ics-end-date"
                              type="date"
                              value={icsEndDate}
                              onChange={(e) => {
                                setIcsEndDate(e.target.value);
                                setIcsExportNotice(null);
                              }}
                              className={`px-2.5 py-1 text-xs font-mono-tabular ${theme.inputClass}`}
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleExportDoneIcs}
                          className={`px-3.5 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${theme.primaryButtonClass}`}
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download .ics
                        </button>
                      </div>
                      {icsExportNotice && (
                        <p className={`text-xs ${theme.mutedTextClass}`}>{icsExportNotice}</p>
                      )}
                    </div>
                  )}

                  {/* Batch Selection Toolbar */}
                  {isSelectionMode && filteredReminders.length > 0 && (
                    <div
                      className={`mt-3 px-3.5 py-2.5 rounded-xl border ${theme.dividerClass} ${
                        theme.isDark ? 'bg-[#0E141B]' : 'bg-black/[0.02]'
                      } flex flex-wrap items-center justify-between gap-3`}
                    >
                      <label className={`flex items-center gap-2.5 text-xs font-medium cursor-pointer ${theme.bodyTextClass}`}>
                        <input
                          type="checkbox"
                          checked={
                            filteredReminders.length > 0 &&
                            filteredReminders.every((r) => selectedIds.includes(r.id))
                          }
                          onChange={handleToggleSelectAllVisible}
                          className="w-4 h-4 cursor-pointer"
                        />
                        <span>
                          Select All ({filteredReminders.length})
                        </span>
                        <span className={`font-mono-tabular ${theme.mutedTextClass}`}>
                          · {selectedIds.filter((id) => filteredReminders.some((r) => r.id === id)).length} selected
                        </span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleDeleteSelectedReminders}
                          disabled={selectedIds.length === 0}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete Selected ({selectedIds.length})
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Monthly Calendar Grid (shown on Calendar tab) */}
                  {filterTab === 'calendar' && (
                    <MonthlyCalendarView
                      reminders={calendarUpcomingReminders}
                      monthDate={calendarMonth}
                      selectedDateKey={selectedCalendarDateKey}
                      todayDateKey={todayLocalDateKey}
                      theme={theme}
                      onChangeMonth={setCalendarMonth}
                      onSelectDateKey={setSelectedCalendarDateKey}
                    />
                  )}

                  <div className="mt-4 flex items-stretch gap-3">
                    {theme.hasOrnaments === 'botanical' && (
                      <div className="hidden sm:block pt-1">
                        <MarginClimbingVine />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      {filteredReminders.length === 0 ? (
                        <div className={`py-10 text-center text-sm ${theme.mutedTextClass} space-y-3`}>
                          <div>
                            {searchQuery.trim()
                              ? `No reminders match "${searchQuery.trim()}".`
                              : filterTab === 'calendar'
                              ? selectedCalendarDateKey
                                ? `No upcoming reminders on ${formatDateKeyLabel(selectedCalendarDateKey)}.`
                                : `No upcoming reminders in ${calendarMonth.toLocaleDateString(undefined, {
                                    month: 'long',
                                    year: 'numeric',
                                  })}.`
                              : filterTab === 'archive'
                              ? 'Archive is empty. Completed reminders move here automatically after your chosen retention period.'
                              : filterTab === 'done'
                              ? 'No active completed reminders. Older completed items move to Archive automatically.'
                              : filterTab === 'today'
                              ? 'Nothing due today. Jot a reminder above or check Upcoming.'
                              : filterTab === 'recurring'
                              ? 'No recurring alarms yet. Open any reminder settings to set daily, weekday, or interval repeats.'
                              : 'Nothing scheduled yet. Jot a time and a task above to add your first reminder.'}
                          </div>
                          {filterTab === 'calendar' && selectedCalendarDateKey && !searchQuery.trim() && (
                            <div className="flex flex-wrap items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const [y, m, d] = selectedCalendarDateKey.split('-').map(Number);
                                  const target = y && m && d ? new Date(y, m - 1, d) : new Date();
                                  const formatted = target.toLocaleDateString(undefined, {
                                    month: 'short',
                                    day: 'numeric',
                                  });
                                  setWhenInput(`${formatted} 9:00am`);
                                  whenInputRef.current?.focus();
                                  whenInputRef.current?.scrollIntoView({
                                    behavior: 'smooth',
                                    block: 'center',
                                  });
                                }}
                                className={`px-3 py-1.5 text-xs font-medium ${theme.secondaryButtonClass}`}
                              >
                                Schedule for this day
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedCalendarDateKey(null)}
                                className={`px-3 py-1.5 text-xs font-medium ${theme.secondaryButtonClass}`}
                              >
                                Show whole month
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <ul className="space-y-0">
                          {filteredReminders.map((item, idx) => {
                            const activeToneId =
                              item.alertKind === 'alarm'
                                ? item.ringtoneId
                                : item.notificationToneId;
                            const activeToneName = getToneName(activeToneId, customTones);
                            const effectiveIso = item.snoozedUntil || item.triggerAt;
                            const isSelected = selectedIds.includes(item.id);
                            const assignedCategory = item.categoryId
                              ? categories.find((c) => c.id === item.categoryId)
                              : undefined;
                            const accentStyle = getTaskAccentStyle(item.accentColor, theme.isDark);
                            const nextItem = filteredReminders[idx + 1];
                            const nextHasAccent = Boolean(
                              nextItem && getTaskAccentStyle(nextItem.accentColor, theme.isDark)
                            );
                            const isCompleting = Boolean(completingIds[item.id]);
                            const shouldAnimateExit =
                              isCompleting && filterTab !== 'done' && filterTab !== 'archive';

                            const clearLongPressTimer = () => {
                              if (longPressTimerRef.current !== null) {
                                window.clearTimeout(longPressTimerRef.current);
                                longPressTimerRef.current = null;
                              }
                            };

                            return (
                              <li
                                key={item.id}
                                style={accentStyle}
                                className={`touch-manipulation transition-colors ${
                                  accentStyle
                                    ? 'my-2 px-3.5 py-3.5 rounded-xl border'
                                    : `py-4 first:pt-1 ${
                                        nextHasAccent
                                          ? ''
                                          : `border-b ${theme.dividerClass} last:border-b-0`
                                      }`
                                } ${shouldAnimateExit ? 'task-row-completing' : ''}`}
                                onContextMenu={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  const now = Date.now();
                                  if (
                                    contextMenu?.reminder.id === item.id &&
                                    now - longPressOpenedAtRef.current < 500
                                  ) {
                                    return;
                                  }
                                  setContextMenu({
                                    reminder: item,
                                    x: e.clientX,
                                    y: e.clientY,
                                    openedAt: now,
                                  });
                                }}
                                onTouchStart={(e) => {
                                  if (e.touches.length !== 1) {
                                    clearLongPressTimer();
                                    return;
                                  }
                                  const touch = e.touches[0];
                                  const startX = touch.clientX;
                                  const startY = touch.clientY;
                                  touchOriginRef.current = { x: startX, y: startY, itemId: item.id };
                                  clearLongPressTimer();
                                  longPressTimerRef.current = window.setTimeout(() => {
                                    longPressTimerRef.current = null;
                                    const now = Date.now();
                                    longPressOpenedAtRef.current = now;
                                    suppressNextClickRef.current = true;
                                    if (
                                      typeof navigator !== 'undefined' &&
                                      typeof navigator.vibrate === 'function'
                                    ) {
                                      try {
                                        navigator.vibrate(14);
                                      } catch {
                                        // ignore vibration errors
                                      }
                                    }
                                    setContextMenu({
                                      reminder: item,
                                      x: startX,
                                      y: startY,
                                      openedAt: now,
                                    });
                                  }, 480);
                                }}
                                onTouchMove={(e) => {
                                  if (!touchOriginRef.current || e.touches.length !== 1) {
                                    clearLongPressTimer();
                                    return;
                                  }
                                  const touch = e.touches[0];
                                  const dx = touch.clientX - touchOriginRef.current.x;
                                  const dy = touch.clientY - touchOriginRef.current.y;
                                  if (Math.hypot(dx, dy) > 10) {
                                    clearLongPressTimer();
                                    touchOriginRef.current = null;
                                  }
                                }}
                                onTouchEnd={() => {
                                  clearLongPressTimer();
                                  touchOriginRef.current = null;
                                  if (suppressNextClickRef.current) {
                                    window.setTimeout(() => {
                                      suppressNextClickRef.current = false;
                                    }, 350);
                                  }
                                }}
                                onTouchCancel={() => {
                                  clearLongPressTimer();
                                  touchOriginRef.current = null;
                                }}
                                onClickCapture={(e) => {
                                  if (suppressNextClickRef.current) {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    suppressNextClickRef.current = false;
                                  }
                                }}
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-start gap-3 min-w-0 flex-1">
                                    {isSelectionMode ? (
                                      <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={() => toggleSelectItem(item.id)}
                                        aria-label={`Select ${item.title} for batch deletion`}
                                        className="mt-1.5 w-4 h-4 shrink-0 cursor-pointer"
                                      />
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleToggleComplete(item)}
                                        aria-label={
                                          item.completed
                                            ? `Mark ${item.title} active`
                                            : `Mark ${item.title} done`
                                        }
                                        className={`mt-1 w-5 h-5 !rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                          item.completed
                                            ? theme.primaryButtonClass
                                            : `${theme.dividerClass} hover:border-current`
                                        } ${isCompleting ? 'task-check-pop' : ''}`}
                                      >
                                        {item.completed &&
                                          (isCompleting ? (
                                            <svg
                                              viewBox="0 0 24 24"
                                              fill="none"
                                              stroke="currentColor"
                                              strokeWidth={2.75}
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                              className="w-3.5 h-3.5"
                                              aria-hidden="true"
                                            >
                                              <path
                                                d="M5 12.5l4.5 4.5L19 7"
                                                pathLength={1}
                                                className="task-check-stroke"
                                              />
                                            </svg>
                                          ) : (
                                            <Check className="w-3.5 h-3.5" />
                                          ))}
                                      </button>
                                    )}

                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                        {assignedCategory && (
                                          <span
                                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                                            style={{ backgroundColor: assignedCategory.color }}
                                            title={`Category: ${assignedCategory.name}`}
                                            aria-hidden="true"
                                          />
                                        )}
                                        <span
                                          className={`text-base font-semibold leading-snug transition-opacity duration-200 ${
                                            isCompleting
                                              ? 'task-strike-animate'
                                              : item.completed
                                              ? 'line-through opacity-60'
                                              : ''
                                          } ${theme.bodyTextClass}`}
                                        >
                                          {item.title}
                                        </span>
                                        {assignedCategory && (
                                          <span
                                            className={`text-xs font-medium inline-flex items-center gap-1 ${theme.mutedTextClass}`}
                                          >
                                            <span aria-hidden="true">·</span>
                                            <span style={{ color: theme.isDark ? undefined : assignedCategory.color }}>
                                              {assignedCategory.name}
                                            </span>
                                          </span>
                                        )}
                                      </div>

                                      {/* Primary Time + Countdown */}
                                      <div
                                        className={`mt-1 text-sm font-mono-tabular flex flex-wrap items-center gap-x-2 gap-y-0.5 ${theme.mutedTextClass}`}
                                      >
                                        <span>{formatTriggerDisplay(effectiveIso)}</span>
                                        {!item.completed && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span>{formatRelativeCountdown(effectiveIso, nowMs)}</span>
                                          </>
                                        )}
                                        {item.snoozedUntil && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span className={theme.accentTextClass}>Snoozed</span>
                                          </>
                                        )}
                                      </div>

                                      {/* Unboxed Clean Metadata Line */}
                                      <div
                                        className={`mt-1.5 text-xs flex flex-wrap items-center gap-x-2 gap-y-1 ${theme.mutedTextClass}`}
                                      >
                                        <span className="inline-flex items-center gap-1">
                                          {item.alertKind === 'alarm' ? (
                                            <AlarmClock className="w-3.5 h-3.5" />
                                          ) : item.alertKind === 'notification' ? (
                                            <Bell className="w-3.5 h-3.5" />
                                          ) : (
                                            <Calendar className="w-3.5 h-3.5" />
                                          )}
                                          {item.alertKind === 'alarm'
                                            ? 'Alarm'
                                            : item.alertKind === 'notification'
                                            ? 'Notification'
                                            : 'Calendar event'}
                                        </span>

                                        {item.recurrence.kind !== 'none' && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span className="inline-flex items-center gap-1">
                                              <Repeat className="w-3.5 h-3.5" />
                                              {formatRecurrenceSummary(item.recurrence)}
                                            </span>
                                          </>
                                        )}

                                        {item.alertKind !== 'calendar' && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span className="inline-flex items-center gap-1">
                                              <Music className="w-3.5 h-3.5" />
                                              {activeToneName}
                                            </span>
                                          </>
                                        )}

                                        {item.location && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span className="inline-flex items-center gap-1">
                                              <MapPin className="w-3.5 h-3.5" />
                                              {item.location.triggerOn === 'leave' ? 'Leave' : 'Arrive'}:{' '}
                                              {item.location.label} ({formatDistanceMeters(item.location.radiusMeters)})
                                            </span>
                                          </>
                                        )}

                                        {item.calendarEventId && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span className={theme.accentTextClass}>
                                              On your calendar
                                            </span>
                                            {item.calendarHtmlLink && (
                                              <a
                                                href={item.calendarHtmlLink}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className={`inline-flex items-center gap-1 underline hover:opacity-80 ${theme.accentTextClass}`}
                                              >
                                                Open in Calendar
                                                <ExternalLink className="w-3 h-3" />
                                              </a>
                                            )}
                                          </>
                                        )}
                                      </div>

                                      {/* Original user note & row actions */}
                                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                        {item.alertKind !== 'calendar' && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              playTone(activeToneId, {
                                                loop: false,
                                                volume: item.volume,
                                                vibrate: item.vibrate,
                                                notificationTitle: item.title,
                                                notificationBody: 'Tone test',
                                              })
                                            }
                                            className={`px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1 ${theme.secondaryButtonClass} whitespace-nowrap`}
                                          >
                                            <Play className="w-3 h-3" />
                                            Test tone
                                          </button>
                                        )}

                                        <button
                                          type="button"
                                          onClick={() => setEditingReminder(item)}
                                          className={`px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1 ${theme.secondaryButtonClass} whitespace-nowrap`}
                                        >
                                          <SlidersHorizontal className="w-3 h-3" />
                                          Tone &amp; Repeat
                                        </button>

                                          {!item.calendarEventId && !item.archived && (
                                            <button
                                              type="button"
                                              onClick={() => requestSyncReminderToCalendar(item)}
                                              className={`px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1 ${theme.secondaryButtonClass} whitespace-nowrap`}
                                            >
                                              <CalendarPlus className="w-3 h-3" />
                                              Add to Calendar
                                            </button>
                                          )}

                                          {item.completed && !item.archived && (
                                            <button
                                              type="button"
                                              onClick={() => handleArchiveReminder(item)}
                                              className={`px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1 ${theme.secondaryButtonClass} whitespace-nowrap`}
                                            >
                                              <Archive className="w-3 h-3" />
                                              Archive
                                            </button>
                                          )}

                                          {item.archived && (
                                            <button
                                              type="button"
                                              onClick={() => handleRestoreFromArchive(item)}
                                              className={`px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1 ${theme.secondaryButtonClass} whitespace-nowrap`}
                                            >
                                              <ArchiveRestore className="w-3 h-3" />
                                              Restore to Done
                                            </button>
                                          )}
                                        </div>

                                      {/* Quick Reschedule Buttons */}
                                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                        <span className={`text-[11px] font-medium mr-0.5 ${theme.mutedTextClass}`}>
                                          Reschedule:
                                        </span>

                                        <div
                                          className="relative inline-flex items-stretch"
                                          data-snooze-popover="true"
                                        >
                                          <button
                                            type="button"
                                            onClick={() => handleRescheduleReminder(item, 'hour')}
                                            className={`px-2 py-1 text-[11px] font-medium font-mono-tabular ${theme.secondaryButtonClass} rounded-r-none border-r-0 whitespace-nowrap`}
                                          >
                                            +1 hour
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setSnoozePopoverItemId((cur) =>
                                                cur === item.id ? null : item.id
                                              )
                                            }
                                            aria-label={`Choose custom snooze duration for ${item.title}`}
                                            aria-expanded={snoozePopoverItemId === item.id}
                                            title="Quick custom snooze durations"
                                            className={`px-1.5 py-1 text-[11px] font-medium inline-flex items-center justify-center ${theme.secondaryButtonClass} rounded-l-none`}
                                          >
                                            <ChevronDown className="w-3 h-3" />
                                          </button>

                                          {snoozePopoverItemId === item.id && (
                                            <div
                                              role="menu"
                                              aria-label={`Custom snooze durations for ${item.title}`}
                                              className={`absolute left-0 top-full mt-1.5 z-30 min-w-[164px] p-1.5 shadow-xl ${theme.panelClass}`}
                                            >
                                              <div
                                                className={`px-2 py-1 text-[11px] font-medium border-b mb-1 ${theme.dividerClass} ${theme.mutedTextClass}`}
                                              >
                                                Snooze / Reschedule
                                              </div>
                                              {Array.from(new Set([...snoozeDurations, 60]))
                                                .sort((a, b) => a - b)
                                                .map((mins) => (
                                                  <button
                                                    key={mins}
                                                    type="button"
                                                    role="menuitem"
                                                    onClick={() =>
                                                      handleRescheduleReminderMinutes(item, mins)
                                                    }
                                                    className={`w-full px-2.5 py-1.5 rounded-md text-left text-xs font-medium font-mono-tabular flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                                      theme.isDark
                                                        ? 'hover:bg-white/10'
                                                        : 'hover:bg-black/5'
                                                    } ${theme.bodyTextClass}`}
                                                  >
                                                    <span>
                                                      +
                                                      {mins >= 60 && mins % 60 === 0
                                                        ? `${mins / 60} hour${mins === 60 ? '' : 's'}`
                                                        : `${mins} min`}
                                                    </span>
                                                    {mins !== 60 && (
                                                      <span className={`text-[10px] ${theme.mutedTextClass}`}>
                                                        Preset
                                                      </span>
                                                    )}
                                                  </button>
                                                ))}
                                            </div>
                                          )}
                                        </div>

                                        <button
                                          type="button"
                                          onClick={() => handleRescheduleReminder(item, 'day')}
                                          className={`px-2 py-1 text-[11px] font-medium font-mono-tabular ${theme.secondaryButtonClass} whitespace-nowrap`}
                                        >
                                          +1 day
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleRescheduleReminder(item, 'week')}
                                          className={`px-2 py-1 text-[11px] font-medium font-mono-tabular ${theme.secondaryButtonClass} whitespace-nowrap`}
                                        >
                                          +1 week
                                        </button>
                                      </div>

                                      {(item.originalWhen || item.originalWhat) && (
                                        <p className={`mt-2 text-xs ${theme.mutedTextClass}`}>
                                          You wrote:{' '}
                                          {[item.originalWhen, item.originalWhat]
                                            .filter(Boolean)
                                            .join(' · ')}
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteReminder(item)}
                                    className={`p-1.5 rounded-lg hover:text-red-500 transition-colors cursor-pointer shrink-0 ${theme.mutedTextClass}`}
                                    aria-label={`Remove ${item.title}`}
                                  >
                                    {item.calendarEventId ? (
                                      <Trash2 className="w-4 h-4" />
                                    ) : (
                                      <X className="w-4 h-4" />
                                    )}
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>

                  <div
                    className={`mt-5 pt-3 border-t flex flex-wrap items-center justify-between gap-3 ${theme.dividerClass}`}
                  >
                    <div className="space-y-1">
                      <p className={`text-xs ${theme.mutedTextClass}`}>
                        Removing a line here leaves the calendar entry in place unless you choose to
                        delete it from Google Calendar.
                      </p>
                      <p className={`text-[11px] ${theme.mutedTextClass}`}>
                        Shortcuts:{' '}
                        <kbd className="font-mono-tabular font-semibold">Ctrl+N</kbd> composer ·{' '}
                        <kbd className="font-mono-tabular font-semibold">Ctrl+S</kbd> search ·{' '}
                        <kbd className="font-mono-tabular font-semibold">Esc</kbd> close modal ·{' '}
                        Right-click or long-press any item for quick actions
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => exportRemindersToJson(reminders, customTones)}
                        disabled={reminders.length === 0}
                        className={`px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 ${theme.secondaryButtonClass} disabled:opacity-45 whitespace-nowrap`}
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => exportRemindersToCsv(reminders, customTones)}
                        disabled={reminders.length === 0}
                        className={`px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 ${theme.secondaryButtonClass} disabled:opacity-45 whitespace-nowrap`}
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Secondary Column: Sound Library & Google Calendar */}
          <div className="lg:col-span-5 space-y-6">
            <SoundLibraryPanel
              customTones={customTones}
              defaultRingtoneId={defaultRingtoneId}
              defaultNotificationId={defaultNotificationId}
              notificationPermission={notificationPermission}
              desktopNotificationsEnabled={desktopNotificationsEnabled}
              theme={theme}
              onUploadTone={handleUploadTone}
              onDeleteTone={handleDeleteTone}
              onSetDefaultRingtone={(id) => {
                setDefaultRingtoneId(id);
                setComposerRingtoneId(id);
              }}
              onSetDefaultNotification={(id) => {
                setDefaultNotificationId(id);
                setComposerNotifId(id);
              }}
              onRequestNotificationPermission={handleRequestNotificationPermission}
              onToggleDesktopNotifications={handleToggleDesktopNotifications}
              onTestDesktopNotification={handleTestDesktopNotification}
            />

            <CalendarSyncPanel
              user={user}
              needsAuth={needsAuth}
              isLoggingIn={isLoggingIn}
              isLoadingEvents={isLoadingEvents}
              calendarError={calendarError}
              events={calendarEvents}
              theme={theme}
              onSignIn={handleGoogleSignIn}
              onSignOut={handleGoogleSignOut}
              onRefreshEvents={refreshCalendarEvents}
              onImportEventAsAlarm={handleImportCalendarEvent}
            />

            <SnoozeSettingsPanel
              snoozeDurations={snoozeDurations}
              theme={theme}
              onChangeDurations={setSnoozeDurations}
            />
          </div>
        </div>
      </main>

      {/* Modals & Active Alarm Banner */}
      <TaskSettingsModal
        key={editingReminder?.id ?? 'closed'}
        reminder={editingReminder}
        customTones={customTones}
        categories={categories}
        theme={theme}
        isCalendarConnected={!needsAuth && Boolean(user)}
        onClose={() => setEditingReminder(null)}
        onSave={handleSaveTaskSettings}
        onUploadTone={handleUploadTone}
      />

      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        categories={categories}
        theme={theme}
        onClose={() => setIsCategoryModalOpen(false)}
        onAddCategory={handleAddCategory}
        onDeleteCategory={handleDeleteCategory}
      />

      <ConfirmationDialog
        dialog={confirmDialog}
        theme={theme}
        isBusy={isConfirmBusy}
        onCancel={() => setConfirmDialog(null)}
        onConfirm={handleConfirmExecute}
      />

      <ActiveAlarmBanner
        reminder={activeRinging}
        customTones={customTones}
        snoozeDurations={snoozeDurations}
        theme={theme}
        onDismiss={handleDismissAlarm}
        onSnooze={handleSnoozeAlarm}
      />

      <ReminderContextMenu
        reminder={contextMenu?.reminder ?? null}
        position={contextMenu ? { x: contextMenu.x, y: contextMenu.y } : null}
        openedAt={contextMenu?.openedAt ?? 0}
        theme={theme}
        onClose={() => setContextMenu(null)}
        onDuplicate={handleDuplicateReminder}
        onRescheduleTomorrow={handleRescheduleToTomorrow}
        onAddToCalendar={requestSyncReminderToCalendar}
      />

      <OfflineIndicator />
    </div>
  );
}
