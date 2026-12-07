import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { ReminderCategory } from '../types';
import { ThemeDefinition } from '../lib/themes';

interface CategoryManagerModalProps {
  isOpen: boolean;
  categories: ReminderCategory[];
  theme: ThemeDefinition;
  onClose: () => void;
  onAddCategory: (name: string, color: string) => void;
  onDeleteCategory: (id: string) => void;
}

const COLOR_PRESETS = [
  '#2563EB', // Cobalt
  '#16A34A', // Leaf
  '#9D4E68', // Rosewood
  '#D97706', // Amber
  '#0D9488', // Teal
  '#7C3AED', // Violet
  '#DC2626', // Crimson
  '#4B5563', // Slate
];

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  isOpen,
  categories,
  theme,
  onClose,
  onAddCategory,
  onDeleteCategory,
}) => {
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLOR_PRESETS[0]);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a category name.');
      return;
    }
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('A category with that name already exists.');
      return;
    }
    setError(null);
    onAddCategory(trimmed, color);
    setName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-manager-title"
    >
      <div className={`w-full max-w-md p-6 ${theme.panelClass}`}>
        <div className="flex items-center justify-between gap-4">
          <h3 id="category-manager-title" className={`text-xl font-semibold ${theme.headingClass}`}>
            Categories &amp; Color Labels
          </h3>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg hover:bg-black/5 cursor-pointer ${theme.mutedTextClass}`}
            aria-label="Close category manager"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className={`block text-xs font-medium mb-1.5 ${theme.mutedTextClass}`}>
              New category name
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Finance, Study, Family"
                className={`flex-1 px-3 py-2 text-sm ${theme.inputClass}`}
              />
              <button
                type="submit"
                className={`px-3.5 py-2 text-xs inline-flex items-center gap-1 ${theme.primaryButtonClass} whitespace-nowrap`}
              >
                <Plus className="w-3.5 h-3.5" />
                Create
              </button>
            </div>
          </div>

          <div>
            <div className={`text-xs font-medium mb-1.5 ${theme.mutedTextClass}`}>Color label</div>
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setColor(preset)}
                  aria-label={`Select color ${preset}`}
                  className={`w-6 h-6 rounded-md transition-transform cursor-pointer ${
                    color.toLowerCase() === preset.toLowerCase()
                      ? 'ring-2 ring-offset-2 ring-current scale-110'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: preset }}
                />
              ))}
              <label className="inline-flex items-center gap-1.5 text-xs ml-1 cursor-pointer">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer p-0"
                  aria-label="Custom color picker"
                />
                <span className={theme.mutedTextClass}>Custom</span>
              </label>
            </div>
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}
        </form>

        <div className={`mt-5 pt-4 border-t ${theme.dividerClass}`}>
          <div className={`text-xs font-medium mb-2.5 ${theme.mutedTextClass}`}>
            Saved categories
          </div>
          <ul className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
            {categories.map((cat) => (
              <li
                key={cat.id}
                className={`flex items-center justify-between gap-3 px-3 py-2 rounded-xl border ${theme.dividerClass}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3 h-3 rounded-xs shrink-0"
                    style={{ backgroundColor: cat.color }}
                    aria-hidden="true"
                  />
                  <span className={`text-sm font-medium truncate ${theme.bodyTextClass}`}>
                    {cat.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteCategory(cat.id)}
                  className={`p-1.5 rounded-lg hover:text-red-500 transition-colors cursor-pointer ${theme.mutedTextClass}`}
                  aria-label={`Delete category ${cat.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
