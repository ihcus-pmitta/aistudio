import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ThemeDefinition } from '../lib/themes';

interface PWAInstallButtonProps {
  theme: ThemeDefinition;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ theme }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  useEffect(() => {
    if (!showGuideModal) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowGuideModal(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showGuideModal]);

  // Suppress install prompt when already running inside installed PWA / Play Store TWA
  if (isInstalled) {
    return null;
  }

  const originUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://your-app-domain.com';
  const bubblewrapCmd = `npx @bubblewrap/cli init --manifest ${originUrl}/manifest.webmanifest`;

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(bubblewrapCmd);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
          isInstallable ? theme.primaryButtonClass : theme.secondaryButtonClass
        }`}
        title="Install on phone or package for Google Play Store"
      >
        {isInstallable ? (
          <>
            <Download className="w-3.5 h-3.5" />
            <span>Install App</span>
          </>
        ) : (
          <>
            <Smartphone className="w-3.5 h-3.5" />
            <span>Get Mobile App</span>
          </>
        )}
      </button>

      {showGuideModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-playstore-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowGuideModal(false);
            }}
          >
            <div className={`w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 ${theme.panelClass}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="pwa-playstore-title" className={`text-lg font-bold ${theme.headingClass}`}>
                  Mobile App &amp; Google Play Packaging
                </h3>
                <p className={`mt-1 text-xs ${theme.mutedTextClass}`}>
                  Reminder Notepad is configured as an offline-ready Progressive Web App (PWA) for
                  Android, iOS, and Google Play Trusted Web Activity (TWA).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close mobile install guide"
                className={`p-1.5 rounded-lg ${theme.mutedTextClass} hover:bg-black/5 cursor-pointer`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {isIOS ? (
                <div className={`p-3.5 rounded-xl border ${theme.dividerClass}`}>
                  <div className={`font-semibold mb-1.5 ${theme.bodyTextClass}`}>
                    Install on iPhone / iPad (Safari)
                  </div>
                  <ol className={`list-decimal pl-4 space-y-1 ${theme.mutedTextClass}`}>
                    <li>
                      Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                    </li>
                    <li>
                      Scroll down and tap <strong>Add to Home Screen</strong>.
                    </li>
                    <li>Launch Reminder Notepad in full-screen standalone mode.</li>
                  </ol>
                </div>
              ) : (
                <div className={`p-3.5 rounded-xl border ${theme.dividerClass}`}>
                  <div className={`font-semibold mb-1.5 ${theme.bodyTextClass}`}>
                    Install Directly on Android or Desktop
                  </div>
                  <p className={theme.mutedTextClass}>
                    Open your deployed app URL directly in Chrome or Edge (outside an embedded
                    preview frame) and tap <strong>Install App</strong> or{' '}
                    <strong>Add to Home screen</strong> in the browser menu.
                  </p>
                </div>
              )}

              <div className={`p-3.5 rounded-xl border ${theme.dividerClass} space-y-2`}>
                <div className={`font-semibold ${theme.bodyTextClass}`}>
                  Home Screen Quick-Add Shortcut (Widget Mode)
                </div>
                <p className={theme.mutedTextClass}>
                  Long-press the installed app icon on Android or desktop and drag{' '}
                  <strong>New Reminder</strong> to your home screen to launch straight into the
                  composer (<code>/?action=new-reminder</code>).
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowGuideModal(false);
                      window.dispatchEvent(
                        new CustomEvent('reminder-shortcut-action', {
                          detail: { action: 'new-reminder' },
                        })
                      );
                    }}
                    className={`px-2.5 py-1 text-xs ${theme.secondaryButtonClass}`}
                  >
                    Launch Quick-Add Composer
                  </button>
                </div>
              </div>

              <div className={`p-3.5 rounded-xl border ${theme.dividerClass} space-y-2`}>
                <div className={`font-semibold ${theme.bodyTextClass}`}>
                  Publish to Google Play Store (.aab via TWA)
                </div>
                <ul className={`space-y-1.5 ${theme.mutedTextClass}`}>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Web App Manifest (`/manifest.webmanifest`) &amp; home-screen shortcuts configured</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Service Worker offline caching &amp; custom ringtone IndexedDB storage active</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>192x192, 512x512, maskable 512x512 PNG icons &amp; assetlinks.json included</span>
                  </li>
                </ul>

                <p className={`pt-1 ${theme.mutedTextClass}`}>
                  Once deployed to your public HTTPS domain, wrap it into a signed Play Store{' '}
                  <code>.aab</code> bundle using Google&apos;s Bubblewrap CLI (or PWABuilder):
                </p>
                <div
                  className={`p-2.5 rounded-lg border ${theme.dividerClass} font-mono-tabular text-[11px] break-all ${theme.bodyTextClass}`}
                >
                  {bubblewrapCmd}
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className={theme.mutedTextClass}>
                    Then run <code>npx @bubblewrap/cli build</code> &amp; update{' '}
                    <code>public/.well-known/assetlinks.json</code> with your Play App Signing SHA-256.
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCommand}
                    className={`px-2.5 py-1 text-xs shrink-0 ${theme.secondaryButtonClass}`}
                  >
                    {copiedCmd ? 'Copied' : 'Copy CLI'}
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className={`px-4 py-2 text-xs ${theme.primaryButtonClass}`}
              >
                Done
              </button>
            </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
