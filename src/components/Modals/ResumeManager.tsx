import { useState, useEffect, useRef } from 'react';
import { X, FileText } from 'lucide-react';

interface ResumeEntry {
  name: string;
  count: number;
}

interface ResumeManagerProps {
  open: boolean;
  resumes: ResumeEntry[];
  onClose: () => void;
  onRename: (oldName: string, newName: string) => Promise<void>;
}

export function ResumeManager({ open, resumes, onClose, onRename }: ResumeManagerProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusable = panel.querySelectorAll<HTMLElement>(
      'button, input, [tabindex]:not([tabindex="-1"])'
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    function trapFocus(e: KeyboardEvent) {
      if (e.key !== 'Tab') return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }
    panel.addEventListener('keydown', trapFocus);
    return () => panel.removeEventListener('keydown', trapFocus);
  }, [open, editing]);

  const startEdit = (name: string) => {
    setEditing(name);
    setEditValue(name);
  };

  const handleSaveRename = async () => {
    if (!editing || !editValue.trim() || editValue.trim() === editing) {
      setEditing(null);
      return;
    }
    setSaving(true);
    try {
      await onRename(editing, editValue.trim());
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/40" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="resume-manager-title"
        className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-card bg-white p-6 shadow-2xl dark:bg-card-dark"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600" />
            <h2 id="resume-manager-title" className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Resume Manager
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
            aria-label="Close resume manager"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {resumes.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            No resumes tracked yet. Add a resume name when creating a job.
          </p>
        ) : (
          <ul className="max-h-80 space-y-2 overflow-y-auto">
            {resumes.map(({ name, count }) => (
              <li
                key={name}
                className="flex items-center justify-between rounded-input border border-gray-100 px-3 py-2 dark:border-gray-700"
              >
                {editing === name ? (
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="flex-1 rounded-input border border-gray-200 px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-800"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleSaveRename();
                        if (e.key === 'Escape') setEditing(null);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveRename()}
                      disabled={saving}
                      className="text-xs text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {name}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="rounded-badge bg-gray-100 px-2 py-0.5 text-xs text-gray-500 dark:bg-gray-700 dark:text-gray-400">
                        {count} {count === 1 ? 'use' : 'uses'}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEdit(name)}
                        className="text-xs text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Rename
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
