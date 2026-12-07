import React from 'react';
import { AlertTriangle, Calendar, X } from 'lucide-react';
import { ConfirmDialogState } from '../types';
import { ThemeDefinition } from '../lib/themes';

interface ConfirmationDialogProps {
  dialog: ConfirmDialogState | null;
  theme: ThemeDefinition;
  isBusy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  dialog,
  theme,
  isBusy,
  onCancel,
  onConfirm,
}) => {
  if (!dialog) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className={`w-full max-w-md p-6 ${theme.panelClass} relative`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                dialog.destructive
                  ? 'bg-red-500/15 text-red-600'
                  : theme.isDark
                  ? 'bg-[#D4AF37]/15 text-[#E7C873]'
                  : 'bg-black/5 text-current'
              }`}
            >
              {dialog.destructive ? <AlertTriangle className="w-4 h-4" /> : <Calendar className="w-4 h-4" />}
            </div>
            <h3 id="confirm-dialog-title" className={`text-lg font-semibold ${theme.bodyTextClass}`}>
              {dialog.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            className={`p-1.5 rounded-lg hover:bg-black/5 transition-colors cursor-pointer ${theme.mutedTextClass}`}
            aria-label="Close confirmation dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className={`mt-3 text-sm leading-relaxed ${theme.mutedTextClass}`}>{dialog.description}</p>

        {dialog.details && dialog.details.length > 0 && (
          <ul
            className={`mt-3 p-3 text-xs space-y-1.5 rounded-lg border ${theme.dividerClass} ${
              theme.isDark ? 'bg-[#0E141B]' : 'bg-black/[0.02]'
            } ${theme.bodyTextClass}`}
          >
            {dialog.details.map((line, idx) => (
              <li key={idx} className="leading-snug">
                {line}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            className={`px-4 py-2 text-sm font-medium ${theme.secondaryButtonClass} whitespace-nowrap`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isBusy}
            className={`px-4 py-2 text-sm whitespace-nowrap ${
              dialog.destructive
                ? 'bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors cursor-pointer'
                : theme.primaryButtonClass
            } disabled:opacity-60`}
          >
            {isBusy ? 'Working...' : dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
