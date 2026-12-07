import React, { useRef, useState } from 'react';
import {
  Bell,
  Music,
  Play,
  Smartphone,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { AudioTone, ToneCategory } from '../types';
import {
  BUILTIN_TONES,
  DEVICE_DEFAULT_ID,
  playTone,
  stopActiveTone,
} from '../lib/audioEngine';
import { ThemeDefinition } from '../lib/themes';

interface SoundLibraryPanelProps {
  customTones: AudioTone[];
  defaultRingtoneId: string;
  defaultNotificationId: string;
  notificationPermission: NotificationPermission | 'unsupported';
  desktopNotificationsEnabled: boolean;
  theme: ThemeDefinition;
  onUploadTone: (file: File, category: ToneCategory) => Promise<AudioTone | void>;
  onDeleteTone: (id: string) => Promise<void>;
  onSetDefaultRingtone: (id: string) => void;
  onSetDefaultNotification: (id: string) => void;
  onRequestNotificationPermission: () => Promise<void>;
  onToggleDesktopNotifications: (enabled: boolean) => Promise<void> | void;
  onTestDesktopNotification: () => Promise<void> | void;
}

export const SoundLibraryPanel: React.FC<SoundLibraryPanelProps> = ({
  customTones,
  defaultRingtoneId,
  defaultNotificationId,
  notificationPermission,
  desktopNotificationsEnabled,
  theme,
  onUploadTone,
  onDeleteTone,
  onSetDefaultRingtone,
  onSetDefaultNotification,
  onRequestNotificationPermission,
  onToggleDesktopNotifications,
  onTestDesktopNotification,
}) => {
  const [uploadCategory, setUploadCategory] = useState<ToneCategory>('ringtone');
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ToneCategory>('ringtone');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handlePreview = async (toneId: string, category: ToneCategory) => {
    if (previewingId === toneId) {
      stopActiveTone();
      setPreviewingId(null);
      return;
    }
    setPreviewingId(toneId);
    await playTone(toneId, {
      loop: false,
      volume: 0.85,
      notificationTitle: 'Reminder Notepad',
      notificationBody:
        category === 'ringtone' ? 'Ringtone preview' : 'Notification tone preview',
      onEnded: () => setPreviewingId((prev) => (prev === toneId ? null : prev)),
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploadError(null);
    setIsUploading(true);
    try {
      for (const file of files) {
        await onUploadTone(file, uploadCategory);
      }
      setActiveTab(uploadCategory);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not save audio file.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const deviceDefaultTone = BUILTIN_TONES.find((t) => t.id === DEVICE_DEFAULT_ID)!;
  const filteredBuiltins = BUILTIN_TONES.filter(
    (t) => t.id !== DEVICE_DEFAULT_ID && (t.availableInBoth || t.category === activeTab)
  );
  const filteredCustom = customTones.filter((t) => t.category === activeTab);

  const selectedDefaultId =
    activeTab === 'ringtone' ? defaultRingtoneId : defaultNotificationId;
  const onSelectDefault =
    activeTab === 'ringtone' ? onSetDefaultRingtone : onSetDefaultNotification;

  const formatBytes = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <section className={`p-5 ${theme.panelClass}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className={`text-lg font-semibold ${theme.headingClass}`}>Sound Library</h2>
          <p className={`text-xs mt-0.5 ${theme.mutedTextClass}`}>
            Upload custom tones or pick your phone default
          </p>
        </div>
        <div className={`flex items-center gap-1 ${theme.segmentTrackClass}`}>
          <button
            type="button"
            onClick={() => {
              setActiveTab('ringtone');
              setUploadCategory('ringtone');
            }}
            className={`px-2.5 py-1 text-xs transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'ringtone' ? theme.activeSegmentClass : theme.inactiveSegmentClass
            }`}
          >
            Ringtones
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('notification');
              setUploadCategory('notification');
            }}
            className={`px-2.5 py-1 text-xs transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'notification' ? theme.activeSegmentClass : theme.inactiveSegmentClass
            }`}
          >
            Notifications
          </button>
        </div>
      </div>

      {/* Upload Drop/Pick Bar */}
      <div className={`mt-4 p-3.5 rounded-xl border ${theme.dividerClass} ${theme.isDark ? 'bg-[#0E141B]' : 'bg-black/[0.015]'}`}>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs">
            <span className={theme.mutedTextClass}>Save upload as:</span>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value as ToneCategory)}
              aria-label="Uploaded audio category"
              className={`px-2 py-1 text-xs ${theme.inputClass}`}
            >
              <option value="ringtone">Ringtone (Alarm)</option>
              <option value="notification">Notification Tone</option>
            </select>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac"
              multiple
              onChange={handleFileChange}
              className="hidden"
              id="custom-tone-upload"
            />
            <label
              htmlFor="custom-tone-upload"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ${theme.secondaryButtonClass} whitespace-nowrap`}
            >
              <Upload className="w-3.5 h-3.5" />
              {isUploading ? 'Saving...' : 'Upload Audio'}
            </label>
          </div>
        </div>
        {uploadError && <p className="mt-2 text-xs text-red-500">{uploadError}</p>}
      </div>

      {/* Desktop Notifications Controls */}
      <div
        className={`mt-3 p-3 rounded-xl border ${theme.dividerClass} flex flex-wrap items-center justify-between gap-2.5`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Bell className={`w-4 h-4 shrink-0 ${theme.accentTextClass}`} />
          <div className="min-w-0">
            <div className={`text-xs font-medium ${theme.bodyTextClass}`}>
              Desktop Notifications
            </div>
            <p className={`text-[11px] leading-snug ${theme.mutedTextClass}`}>
              {notificationPermission === 'unsupported'
                ? 'Not supported in this browser.'
                : notificationPermission === 'denied'
                ? 'Blocked in browser site settings — allow alerts there to enable.'
                : notificationPermission === 'default'
                ? 'Enable browser alerts when reminders come due.'
                : desktopNotificationsEnabled
                ? 'Active for due alarms & notifications.'
                : 'Paused · audio and in-app banner still fire.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {notificationPermission === 'default' && (
            <button
              type="button"
              onClick={onRequestNotificationPermission}
              className={`px-3 py-1.5 text-xs font-medium ${theme.primaryButtonClass} whitespace-nowrap`}
            >
              Enable Alerts
            </button>
          )}

          {notificationPermission === 'granted' && (
            <>
              <button
                type="button"
                onClick={onTestDesktopNotification}
                className={`px-2.5 py-1.5 text-xs font-medium ${theme.secondaryButtonClass} whitespace-nowrap`}
              >
                Test Alert
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={desktopNotificationsEnabled}
                onClick={() => onToggleDesktopNotifications(!desktopNotificationsEnabled)}
                className={`px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  desktopNotificationsEnabled
                    ? theme.primaryButtonClass
                    : theme.secondaryButtonClass
                }`}
              >
                {desktopNotificationsEnabled ? 'On' : 'Off'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tone List */}
      <div className="mt-4 space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
        {/* Phone / Device Default */}
        <div
          className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border transition-colors ${
            selectedDefaultId === DEVICE_DEFAULT_ID
              ? theme.isDark
                ? 'border-[#D4AF37]/60 bg-[#D4AF37]/10'
                : 'border-current/20 bg-black/[0.03]'
              : `${theme.dividerClass}`
          }`}
        >
          <button
            type="button"
            onClick={() => onSelectDefault(DEVICE_DEFAULT_ID)}
            className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
          >
            <Smartphone className={`w-4 h-4 shrink-0 ${theme.accentTextClass}`} />
            <div className="min-w-0">
              <div className={`text-sm font-medium truncate ${theme.bodyTextClass}`}>
                {deviceDefaultTone.name}
              </div>
              <div className={`text-[11px] truncate ${theme.mutedTextClass}`}>
                Uses device &amp; calendar default sound
                {selectedDefaultId === DEVICE_DEFAULT_ID ? ' · Default' : ''}
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => handlePreview(DEVICE_DEFAULT_ID, activeTab)}
            className={`p-2 rounded-lg ${theme.secondaryButtonClass}`}
            aria-label={`Preview ${deviceDefaultTone.name}`}
          >
            {previewingId === DEVICE_DEFAULT_ID ? (
              <Square className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Custom Uploaded Tones */}
        {filteredCustom.map((tone) => {
          const isDefault = selectedDefaultId === tone.id;
          return (
            <div
              key={tone.id}
              className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border transition-colors ${
                isDefault
                  ? theme.isDark
                    ? 'border-[#D4AF37]/60 bg-[#D4AF37]/10'
                    : 'border-current/20 bg-black/[0.03]'
                  : `${theme.dividerClass}`
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectDefault(tone.id)}
                className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
              >
                <Music className={`w-4 h-4 shrink-0 ${theme.accentTextClass}`} />
                <div className="min-w-0">
                  <div className={`text-sm font-medium truncate ${theme.bodyTextClass}`}>
                    {tone.name}
                  </div>
                  <div className={`text-[11px] truncate ${theme.mutedTextClass}`}>
                    Custom file{tone.sizeBytes ? ` · ${formatBytes(tone.sizeBytes)}` : ''}
                    {isDefault ? ' · Default' : ''}
                  </div>
                </div>
              </button>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePreview(tone.id, tone.category)}
                  className={`p-2 rounded-lg ${theme.secondaryButtonClass}`}
                  aria-label={`Preview ${tone.name}`}
                >
                  {previewingId === tone.id ? (
                    <Square className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTone(tone.id)}
                  className={`p-2 rounded-lg hover:text-red-500 transition-colors cursor-pointer ${theme.mutedTextClass}`}
                  aria-label={`Remove ${tone.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}

        {/* Built-in Tones */}
        {filteredBuiltins.map((tone) => {
          const isDefault = selectedDefaultId === tone.id;
          return (
            <div
              key={tone.id}
              className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border transition-colors ${
                isDefault
                  ? theme.isDark
                    ? 'border-[#D4AF37]/60 bg-[#D4AF37]/10'
                    : 'border-current/20 bg-black/[0.03]'
                  : `${theme.dividerClass}`
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectDefault(tone.id)}
                className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
              >
                <Bell className={`w-4 h-4 shrink-0 ${theme.mutedTextClass}`} />
                <div className="min-w-0">
                  <div className={`text-sm font-medium truncate ${theme.bodyTextClass}`}>
                    {tone.name}
                  </div>
                  <div className={`text-[11px] truncate ${theme.mutedTextClass}`}>
                    {tone.description}
                    {isDefault ? ' · Default' : ''}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => handlePreview(tone.id, tone.category)}
                className={`p-2 rounded-lg ${theme.secondaryButtonClass}`}
                aria-label={`Preview ${tone.name}`}
              >
                {previewingId === tone.id ? (
                  <Square className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
