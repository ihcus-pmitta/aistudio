import { AudioTone, ToneCategory } from '../types';

const DB_NAME = 'reminder-notepad-audio-db';
const STORE_NAME = 'customTones';
const DB_VERSION = 1;

export const DEVICE_DEFAULT_ID = 'device-default';

export const BUILTIN_TONES: AudioTone[] = [
  {
    id: DEVICE_DEFAULT_ID,
    name: 'Phone / Device Default',
    category: 'ringtone',
    source: 'device-default',
    description: 'Uses your installed device & calendar default sound',
  },
  {
    id: 'bundled-cyberpunk-2077',
    name: 'Cyberpunk 2077',
    category: 'ringtone',
    source: 'builtin',
    availableInBoth: true,
    audioUrl: '/assets/aistudio/Cyberpunk_2077__9f03c6fc.mp3',
    description: 'Sci-fi synth alert chime',
  },
  {
    id: 'bundled-zelda-secret',
    name: 'Zelda Secret',
    category: 'notification',
    source: 'builtin',
    availableInBoth: true,
    audioUrl: '/assets/aistudio/Zelda_Secret_9f56cb23.mp3',
    description: 'Classic discovery chime',
  },
  {
    id: 'bundled-message-notif',
    name: 'Message Notification',
    category: 'notification',
    source: 'builtin',
    availableInBoth: true,
    audioUrl: '/assets/aistudio/Message_notification_e98ce9fd.mp3',
    description: 'Crisp message ping',
  },
  {
    id: 'bundled-gta-bell',
    name: 'GTA Notification Bell',
    category: 'notification',
    source: 'builtin',
    availableInBoth: true,
    audioUrl: '/assets/aistudio/Gta_Notifaction_Bell_52d2cf35.mp3',
    description: 'Distinctive bell chime',
  },
  {
    id: 'bundled-cute-sound',
    name: 'Cute Sound',
    category: 'notification',
    source: 'builtin',
    availableInBoth: true,
    audioUrl: '/assets/aistudio/Cute_sound_1b3fc57d.mp3',
    description: 'Playful sparkling chime',
  },
  {
    id: 'bundled-woody-woodpecker',
    name: 'Woody Woodpecker',
    category: 'ringtone',
    source: 'builtin',
    availableInBoth: true,
    audioUrl: '/assets/aistudio/Woody_Woodpecker_b6ce26c3.mp3',
    description: 'Classic cartoon ringtone',
  },
  {
    id: 'ring-morning-harp',
    name: 'Morning Harp',
    category: 'ringtone',
    source: 'builtin',
    description: 'Warm rising harp arpeggio',
  },
  {
    id: 'ring-warm-marimba',
    name: 'Warm Marimba',
    category: 'ringtone',
    source: 'builtin',
    description: 'Gentle wooden percussion loop',
  },
  {
    id: 'ring-brass-chime',
    name: 'Brass Chime',
    category: 'ringtone',
    source: 'builtin',
    description: 'Resonant bell fifths',
  },
  {
    id: 'ring-gentle-sunrise',
    name: 'Gentle Sunrise',
    category: 'ringtone',
    source: 'builtin',
    description: 'Soft harmonic swell',
  },
  {
    id: 'ring-classic-bell',
    name: 'Classic Bell',
    category: 'ringtone',
    source: 'builtin',
    description: 'Crisp double-bell alarm',
  },
  {
    id: 'notif-dewdrop',
    name: 'Dewdrop Ping',
    category: 'notification',
    source: 'builtin',
    description: 'Clear single water-drop tone',
  },
  {
    id: 'notif-woodblock',
    name: 'Soft Woodblock',
    category: 'notification',
    source: 'builtin',
    description: 'Quick two-tap marimba nudge',
  },
  {
    id: 'notif-crystal',
    name: 'Crystal Chime',
    category: 'notification',
    source: 'builtin',
    description: 'Airy high harmonic chime',
  },
  {
    id: 'notif-paper',
    name: 'Quiet Bell Tap',
    category: 'notification',
    source: 'builtin',
    description: 'Subtle single bell ping',
  },
];

interface StoredToneRecord {
  id: string;
  name: string;
  category: ToneCategory;
  mimeType: string;
  sizeBytes: number;
  createdAt: number;
  blob: Blob;
}

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function listCustomTones(): Promise<AudioTone[]> {
  try {
    const db = await openAudioDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const records = (req.result as StoredToneRecord[]) || [];
        resolve(
          records
            .map((r) => ({
              id: r.id,
              name: r.name,
              category: r.category,
              source: 'custom' as const,
              mimeType: r.mimeType,
              sizeBytes: r.sizeBytes,
              createdAt: r.createdAt,
            }))
            .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
        );
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('Failed to list custom tones:', err);
    return [];
  }
}

export async function saveCustomToneFile(
  file: File,
  category: ToneCategory,
  customName?: string
): Promise<AudioTone> {
  const db = await openAudioDb();
  const cleanName =
    (customName && customName.trim()) ||
    file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
  const record: StoredToneRecord = {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    category,
    mimeType: file.type || 'audio/mpeg',
    sizeBytes: file.size,
    createdAt: Date.now(),
    blob: file,
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });

  return {
    id: record.id,
    name: record.name,
    category: record.category,
    source: 'custom',
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    createdAt: record.createdAt,
  };
}

export async function updateCustomToneMeta(
  id: string,
  updates: { name?: string; category?: ToneCategory }
): Promise<void> {
  const db = await openAudioDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const rec = getReq.result as StoredToneRecord | undefined;
      if (!rec) {
        resolve();
        return;
      }
      if (updates.name !== undefined) rec.name = updates.name.trim() || rec.name;
      if (updates.category !== undefined) rec.category = updates.category;
      const putReq = store.put(rec);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

export async function deleteCustomTone(id: string): Promise<void> {
  const db = await openAudioDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function getCustomToneBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openAudioDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => {
        const rec = req.result as StoredToneRecord | undefined;
        resolve(rec ? rec.blob : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

// Active playback state
let audioCtx: AudioContext | null = null;
let activeAudioEl: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let activeLoopTimer: number | null = null;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function stopActiveTone() {
  if (activeLoopTimer !== null) {
    window.clearInterval(activeLoopTimer);
    activeLoopTimer = null;
  }
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.currentTime = 0;
    activeAudioEl = null;
  }
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
}

function playNotes(
  notes: { freq: number; delay: number; duration: number; type?: OscillatorType }[],
  volume: number
) {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  for (const note of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note.type || 'sine';
    osc.frequency.setValueAtTime(note.freq, now + note.delay);

    const peak = Math.max(0.02, Math.min(0.6, volume * 0.45));
    gain.gain.setValueAtTime(0.0001, now + note.delay);
    gain.gain.exponentialRampToValueAtTime(peak, now + note.delay + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + note.delay + note.duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + note.delay);
    osc.stop(now + note.delay + note.duration + 0.03);
  }
}

function playBuiltinSequence(toneId: string, volume: number): number {
  switch (toneId) {
    case 'ring-morning-harp':
      playNotes(
        [
          { freq: 523.25, delay: 0, duration: 0.45, type: 'triangle' },
          { freq: 659.25, delay: 0.14, duration: 0.45, type: 'triangle' },
          { freq: 783.99, delay: 0.28, duration: 0.5, type: 'triangle' },
          { freq: 987.77, delay: 0.42, duration: 0.65, type: 'sine' },
          { freq: 1046.5, delay: 0.56, duration: 0.75, type: 'sine' },
        ],
        volume
      );
      return 1800;

    case 'ring-warm-marimba':
      playNotes(
        [
          { freq: 440, delay: 0, duration: 0.2, type: 'sine' },
          { freq: 554.37, delay: 0.18, duration: 0.2, type: 'sine' },
          { freq: 659.25, delay: 0.36, duration: 0.28, type: 'sine' },
          { freq: 554.37, delay: 0.56, duration: 0.2, type: 'sine' },
          { freq: 440, delay: 0.74, duration: 0.35, type: 'sine' },
        ],
        volume
      );
      return 1500;

    case 'ring-brass-chime':
      playNotes(
        [
          { freq: 392.0, delay: 0, duration: 0.65, type: 'triangle' },
          { freq: 587.33, delay: 0.2, duration: 0.75, type: 'triangle' },
          { freq: 783.99, delay: 0.45, duration: 0.9, type: 'sine' },
        ],
        volume
      );
      return 1900;

    case 'ring-gentle-sunrise':
      playNotes(
        [
          { freq: 349.23, delay: 0, duration: 0.7, type: 'sine' },
          { freq: 440.0, delay: 0.25, duration: 0.75, type: 'sine' },
          { freq: 523.25, delay: 0.5, duration: 0.85, type: 'sine' },
          { freq: 698.46, delay: 0.75, duration: 0.95, type: 'sine' },
        ],
        volume
      );
      return 2100;

    case 'ring-classic-bell':
      playNotes(
        [
          { freq: 880, delay: 0, duration: 0.18, type: 'triangle' },
          { freq: 1174.66, delay: 0.12, duration: 0.22, type: 'triangle' },
          { freq: 880, delay: 0.35, duration: 0.18, type: 'triangle' },
          { freq: 1174.66, delay: 0.47, duration: 0.3, type: 'triangle' },
        ],
        volume
      );
      return 1350;

    case 'notif-dewdrop':
      playNotes(
        [
          { freq: 783.99, delay: 0, duration: 0.25, type: 'sine' },
          { freq: 1174.66, delay: 0.1, duration: 0.45, type: 'sine' },
        ],
        volume
      );
      return 900;

    case 'notif-woodblock':
      playNotes(
        [
          { freq: 620, delay: 0, duration: 0.1, type: 'triangle' },
          { freq: 820, delay: 0.14, duration: 0.12, type: 'triangle' },
        ],
        volume
      );
      return 700;

    case 'notif-crystal':
      playNotes(
        [
          { freq: 1046.5, delay: 0, duration: 0.35, type: 'sine' },
          { freq: 1567.98, delay: 0.08, duration: 0.55, type: 'sine' },
        ],
        volume
      );
      return 950;

    case 'notif-paper':
    default:
      playNotes([{ freq: 740, delay: 0, duration: 0.28, type: 'sine' }], volume);
      return 800;
  }
}

export interface DesktopNotificationOptions {
  useDeviceDefaultSound?: boolean;
  tag?: string;
  requireInteraction?: boolean;
  data?: Record<string, unknown>;
  onClick?: () => void;
}

export async function triggerDeviceNotification(
  title: string,
  body: string,
  optionsOrDefaultSound: boolean | DesktopNotificationOptions = false
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const opts: DesktopNotificationOptions =
    typeof optionsOrDefaultSound === 'boolean'
      ? { useDeviceDefaultSound: optionsOrDefaultSound }
      : optionsOrDefaultSound;

  const notifOptions: NotificationOptions = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: opts.tag,
    requireInteraction: opts.requireInteraction ?? false,
    silent: !(opts.useDeviceDefaultSound ?? false),
    data: opts.data,
  };

  try {
    const notif = new Notification(title, notifOptions);
    notif.onclick = () => {
      try {
        window.focus();
      } catch {
        // ignore focus restrictions
      }
      notif.close();
      opts.onClick?.();
    };
    return true;
  } catch {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(title, notifOptions);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }
}

export async function playTone(
  toneId: string,
  options?: {
    loop?: boolean;
    volume?: number;
    vibrate?: boolean;
    notificationTitle?: string;
    notificationBody?: string;
    skipNotification?: boolean;
    onEnded?: () => void;
  }
): Promise<void> {
  stopActiveTone();

  const loop = options?.loop ?? false;
  const volume = options?.volume ?? 0.85;

  if (options?.vibrate && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(loop ? [280, 140, 280, 300] : [140]);
    } catch {
      // Ignore vibration errors on unsupported desktops
    }
  }

  if (toneId === DEVICE_DEFAULT_ID) {
    const notified = options?.skipNotification
      ? false
      : await triggerDeviceNotification(
          options?.notificationTitle || 'Reminder Notepad',
          options?.notificationBody || 'Device default tone preview',
          { useDeviceDefaultSound: true }
        );
    // If OS notification wasn't fired (or skipped), give a subtle cue
    if (!notified && !options?.skipNotification) {
      const cycleMs = playBuiltinSequence('notif-dewdrop', volume * 0.7);
      if (loop) {
        activeLoopTimer = window.setInterval(() => {
          playBuiltinSequence('notif-dewdrop', volume * 0.7);
        }, cycleMs);
      } else if (options?.onEnded) {
        window.setTimeout(options.onEnded, cycleMs);
      }
    } else if (!loop && options?.onEnded) {
      window.setTimeout(options.onEnded, 1000);
    }
    return;
  }

  const builtinWithUrl = BUILTIN_TONES.find((t) => t.id === toneId && Boolean(t.audioUrl));
  if (builtinWithUrl?.audioUrl) {
    const audio = new Audio(builtinWithUrl.audioUrl);
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.loop = loop;
    audio.onended = () => {
      if (!loop) {
        stopActiveTone();
        options?.onEnded?.();
      }
    };
    activeAudioEl = audio;
    try {
      await audio.play();
      return;
    } catch (err) {
      console.warn('Bundled audio playback blocked or failed, falling back:', err);
    }
  }

  if (toneId.startsWith('custom-')) {
    const blob = await getCustomToneBlob(toneId);
    if (blob) {
      const url = URL.createObjectURL(blob);
      activeObjectUrl = url;
      const audio = new Audio(url);
      audio.volume = Math.max(0, Math.min(1, volume));
      audio.loop = loop;
      audio.onended = () => {
        if (!loop) {
          stopActiveTone();
          options?.onEnded?.();
        }
      };
      activeAudioEl = audio;
      try {
        await audio.play();
        return;
      } catch (err) {
        console.warn('Custom audio playback blocked or failed, falling back:', err);
      }
    }
  }

  const cycleMs = playBuiltinSequence(toneId, volume);
  if (loop) {
    activeLoopTimer = window.setInterval(() => {
      playBuiltinSequence(toneId, volume);
    }, cycleMs);
  } else if (options?.onEnded) {
    window.setTimeout(options.onEnded, cycleMs);
  }
}

export function getToneName(toneId: string, customTones: AudioTone[]): string {
  const builtin = BUILTIN_TONES.find((t) => t.id === toneId);
  if (builtin) return builtin.name;
  const custom = customTones.find((t) => t.id === toneId);
  if (custom) return custom.name;
  return 'Phone / Device Default';
}
