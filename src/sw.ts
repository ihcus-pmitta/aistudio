import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import type { PrecacheEntry } from 'workbox-precaching';

interface SwWindowClient {
  url: string;
  focused?: boolean;
  focus?: () => Promise<SwWindowClient>;
  postMessage: (message: unknown) => void;
}

interface SwScope extends EventTarget {
  __WB_MANIFEST: Array<PrecacheEntry | string>;
  skipWaiting: () => Promise<void>;
  clients: {
    claim: () => Promise<void>;
    matchAll: (options?: { type?: string; includeUncontrolled?: boolean }) => Promise<SwWindowClient[]>;
    openWindow?: (url: string) => Promise<SwWindowClient | null>;
  };
  registration: {
    showNotification: (title: string, options?: NotificationOptions & { actions?: Array<{ action: string; title: string }> }) => Promise<void>;
  };
}

const sw = self as unknown as SwScope;
const SHORTCUT_CHANNEL_NAME = 'reminder-notepad-shortcuts';

const precacheManifest = (self as unknown as SwScope).__WB_MANIFEST || [];
precacheAndRoute(precacheManifest, {
  ignoreURLParametersMatching: [/^action$/, /^when$/, /^what$/],
});
cleanupOutdatedCaches();

// Navigation fallback for production builds (including PWA ?action= shortcut launches offline)
if (precacheManifest.length > 0) {
  const navHandler = createHandlerBoundToURL('/index.html');
  const navigationRoute = new NavigationRoute(navHandler, {
    denylist: [/^\/api\//, /^\/\.well-known\//],
  });
  registerRoute(navigationRoute);
}

// Google Fonts offline runtime caching
registerRoute(
  /^https:\/\/fonts\.googleapis\.com\/.*/i,
  new CacheFirst({
    cacheName: 'google-fonts-cache',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 12, maxAgeSeconds: 60 * 60 * 24 * 365 }),
    ],
  })
);

registerRoute(
  /^https:\/\/fonts\.gstatic\.com\/.*/i,
  new CacheFirst({
    cacheName: 'gstatic-fonts-cache',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 24, maxAgeSeconds: 60 * 60 * 24 * 365 }),
    ],
  })
);

function broadcastShortcutAction(payload: {
  action: string;
  when?: string;
  what?: string;
}) {
  try {
    const channel = new BroadcastChannel(SHORTCUT_CHANNEL_NAME);
    channel.postMessage({ type: 'PWA_SHORTCUT_ACTION', ...payload });
    channel.close();
  } catch {
    // BroadcastChannel unavailable in older runtimes
  }

  sw.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then((clients) => {
      for (const client of clients) {
        client.postMessage({ type: 'PWA_SHORTCUT_ACTION', ...payload });
      }
    })
    .catch(() => {});
}

// Intercept PWA shortcut navigation launches (e.g. /?action=new-reminder or /?action=today)
sw.addEventListener('fetch', ((event: Event) => {
  const fetchEvent = event as unknown as {
    request: Request;
  };
  const req = fetchEvent.request;
  if (!req || req.mode !== 'navigate') return;

  try {
    const url = new URL(req.url);
    const action = url.searchParams.get('action');
    if (action === 'new-reminder' || action === 'today') {
      broadcastShortcutAction({
        action,
        when: url.searchParams.get('when') ?? undefined,
        what: url.searchParams.get('what') ?? undefined,
      });
    }
  } catch {
    // Ignore malformed URLs
  }
}) as EventListener);

// Handle persistent home-screen/notification shortcut clicks and desktop reminder alerts
sw.addEventListener('notificationclick', ((event: Event) => {
  const notifEvent = event as unknown as {
    action?: string;
    notification: Notification & { data?: Record<string, unknown> };
    waitUntil: (promise: Promise<unknown>) => void;
  };

  notifEvent.notification.close();

  const notifData = notifEvent.notification?.data;
  if (notifData?.type === 'reminder-alert') {
    const reminderId =
      typeof notifData.reminderId === 'string' ? notifData.reminderId : undefined;
    notifEvent.waitUntil(
      sw.clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .then(async (clients) => {
          for (const client of clients) {
            if (client.focus) {
              await client.focus();
            }
            client.postMessage({ type: 'REMINDER_NOTIFICATION_CLICKED', reminderId });
            return;
          }
          if (sw.clients.openWindow) {
            await sw.clients.openWindow('/');
          }
        })
    );
    return;
  }

  const clickedAction =
    notifEvent.action === 'quick-add' || notifData?.action === 'new-reminder'
      ? 'new-reminder'
      : typeof notifData?.action === 'string'
      ? notifData.action
      : 'new-reminder';

  const targetUrl = `/?action=${encodeURIComponent(clickedAction)}`;

  notifEvent.waitUntil(
    sw.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (clients) => {
        for (const client of clients) {
          if (client.focus) {
            await client.focus();
          }
          client.postMessage({ type: 'PWA_SHORTCUT_ACTION', action: clickedAction });
          return;
        }
        if (sw.clients.openWindow) {
          await sw.clients.openWindow(targetUrl);
        }
      })
  );
}) as EventListener);

sw.addEventListener('message', ((event: Event) => {
  const msgEvent = event as unknown as {
    data?: { type?: string; action?: string };
    waitUntil?: (p: Promise<unknown>) => void;
  };

  if (msgEvent.data?.type === 'SKIP_WAITING') {
    sw.skipWaiting();
    return;
  }

  if (msgEvent.data?.type === 'PIN_QUICK_ADD_NOTIFICATION') {
    const show = sw.registration.showNotification('Reminder Notepad · Quick Entry', {
      body: 'Tap to jump straight into the reminder composer.',
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: 'quick-add-widget',
      data: { action: 'new-reminder' },
      actions: [{ action: 'quick-add', title: '+ New Reminder' }],
    });
    if (msgEvent.waitUntil) msgEvent.waitUntil(show);
  }
}) as EventListener);

sw.addEventListener('install', () => {
  sw.skipWaiting();
});

sw.addEventListener('activate', ((event: Event) => {
  const activateEvent = event as unknown as { waitUntil: (p: Promise<unknown>) => void };
  activateEvent.waitUntil(sw.clients.claim());
}) as EventListener);
