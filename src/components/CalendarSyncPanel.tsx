import React from 'react';
import { User } from 'firebase/auth';
import { AlarmPlus, Calendar, ExternalLink, LogOut, RefreshCw } from 'lucide-react';
import { GoogleCalendarEventSummary } from '../types';
import { formatTriggerDisplay } from '../lib/recurrence';
import { ThemeDefinition } from '../lib/themes';

interface CalendarSyncPanelProps {
  user: User | null;
  needsAuth: boolean;
  isLoggingIn: boolean;
  isLoadingEvents: boolean;
  calendarError: string | null;
  events: GoogleCalendarEventSummary[];
  theme: ThemeDefinition;
  onSignIn: () => void;
  onSignOut: () => void;
  onRefreshEvents: () => void;
  onImportEventAsAlarm: (event: GoogleCalendarEventSummary) => void;
}

export const CalendarSyncPanel: React.FC<CalendarSyncPanelProps> = ({
  user,
  needsAuth,
  isLoggingIn,
  isLoadingEvents,
  calendarError,
  events,
  theme,
  onSignIn,
  onSignOut,
  onRefreshEvents,
  onImportEventAsAlarm,
}) => {
  return (
    <section className={`p-5 ${theme.panelClass}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className={`text-lg font-semibold ${theme.headingClass}`}>Google Calendar</h2>
          <p className={`text-xs mt-0.5 ${theme.mutedTextClass}`}>
            Add reminders as events whenever you choose
          </p>
        </div>

        {!needsAuth && user && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRefreshEvents}
              disabled={isLoadingEvents}
              className={`p-2 rounded-lg ${theme.secondaryButtonClass}`}
              aria-label="Refresh calendar events"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingEvents ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className={`p-2 rounded-lg ${theme.secondaryButtonClass}`}
              aria-label="Disconnect Google Calendar"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {needsAuth || !user ? (
        <div className={`mt-4 p-4 rounded-xl border ${theme.dividerClass} space-y-3`}>
          <p className={`text-xs leading-relaxed ${theme.mutedTextClass}`}>
            Connect Google Calendar to view upcoming events and add selected reminders directly to
            your calendar with confirmation.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            disabled={isLoggingIn}
            className="gsi-material-button w-full sm:w-auto"
          >
            <div className="gsi-material-button-state" />
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon">
                <svg
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  style={{ display: 'block' }}
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
              </div>
              <span className="gsi-material-button-contents">
                {isLoggingIn ? 'Connecting...' : 'Sign in with Google'}
              </span>
            </div>
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div className={`text-xs ${theme.mutedTextClass} space-y-1`}>
            <div className="flex items-center gap-2">
              <Calendar className={`w-3.5 h-3.5 shrink-0 ${theme.accentTextClass}`} />
              <span className="truncate">
                Connected as {user.email || user.displayName || 'Google Account'}
              </span>
            </div>
            <p className="text-[11px] opacity-85">
              Private to your browser session · New events default to Private on Google Calendar
            </p>
          </div>

          {calendarError && <p className="text-xs text-red-500">{calendarError}</p>}

          {isLoadingEvents ? (
            <div className="space-y-2 py-2">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className={`h-12 rounded-xl border ${theme.dividerClass} animate-pulse ${
                    theme.isDark ? 'bg-white/5' : 'bg-black/[0.03]'
                  }`}
                />
              ))}
            </div>
          ) : events.length === 0 ? (
            <p className={`text-xs py-3 ${theme.mutedTextClass}`}>
              No upcoming events found on your primary calendar.
            </p>
          ) : (
            <ul className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {events.map((ev) => (
                <li
                  key={ev.id}
                  className={`p-3 rounded-xl border ${theme.dividerClass} flex items-center justify-between gap-2.5`}
                >
                  <div className="min-w-0">
                    <div className={`text-sm font-medium truncate ${theme.bodyTextClass}`}>
                      {ev.summary}
                    </div>
                    <div className={`text-xs font-mono-tabular ${theme.mutedTextClass}`}>
                      {ev.start ? formatTriggerDisplay(ev.start) : 'All day'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onImportEventAsAlarm(ev)}
                      className={`px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1 ${theme.secondaryButtonClass} whitespace-nowrap`}
                      title="Attach custom ringtone or recurring alarm to this event"
                    >
                      <AlarmPlus className="w-3.5 h-3.5" />
                      Set tone
                    </button>
                    {ev.htmlLink && (
                      <a
                        href={ev.htmlLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`p-1.5 rounded-lg hover:bg-black/5 ${theme.mutedTextClass}`}
                        aria-label={`Open ${ev.summary} in Google Calendar`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};
