import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Star, Clock, FileText, PenLine } from 'lucide-react';
import type { Job, JobFormData, JobStatus, JobPriority } from '../../lib/types';
import { COLUMNS, STATUS_LABELS } from '../../lib/constants';
import {
  todayISO,
  hasDuplicateCompany,
  countWord,
  formatActivityTimestamp,
} from '../../lib/utils';

interface JobFormModalProps {
  open: boolean;
  job: Job | null;
  defaultStatus: JobStatus;
  allJobs: Job[];
  resumeOptions: string[];
  onClose: () => void;
  onSave: (data: JobFormData, existingId?: string) => Promise<void>;
}

type FormTab = 'details' | 'coverLetter' | 'history';

const EMPTY_FORM: JobFormData = {
  company: '',
  role: '',
  linkedinUrl: '',
  resumeUsed: '',
  dateApplied: todayISO(),
  salaryRange: '',
  contactName: '',
  nextFollowUpDate: '',
  priority: 'medium',
  notes: '',
  coverLetter: '',
  status: 'wishlist',
  applicationScore: 0,
};

export function JobFormModal({
  open,
  job,
  defaultStatus,
  allJobs,
  resumeOptions,
  onClose,
  onSave,
}: JobFormModalProps) {
  const [form, setForm] = useState<JobFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<{ company?: string; role?: string; dateApplied?: string }>({});
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<FormTab>('details');
  const [showResumeSuggestions, setShowResumeSuggestions] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  const duplicateWarning =
    !job &&
    form.company.trim() &&
    hasDuplicateCompany(allJobs, form.company);

  useEffect(() => {
    if (open) {
      if (job) {
        setForm({
          company: job.company,
          role: job.role,
          linkedinUrl: job.linkedinUrl ?? '',
          resumeUsed: job.resumeUsed ?? '',
          dateApplied: job.dateApplied,
          salaryRange: job.salaryRange ?? '',
          contactName: job.contactName ?? '',
          nextFollowUpDate: job.nextFollowUpDate ?? '',
          priority: job.priority ?? 'medium',
          notes: job.notes ?? '',
          coverLetter: job.coverLetter ?? '',
          status: job.status,
          applicationScore: job.applicationScore ?? 0,
        });
      } else {
        // For wishlist, don't pre-fill dateApplied (it's optional).
        // For other statuses, pre-fill with today.
        const isWishlist = defaultStatus === 'wishlist';
        setForm({
          ...EMPTY_FORM,
          dateApplied: isWishlist ? '' : todayISO(),
          status: defaultStatus,
        });
      }
      setErrors({});
      setTab('details');
      setTimeout(() => firstInputRef.current?.focus(), 100);
    }
  }, [open, job, defaultStatus]);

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
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    function trapFocus(e: KeyboardEvent) {
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        }
      } else if (document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }

    panel.addEventListener('keydown', trapFocus);
    return () => panel.removeEventListener('keydown', trapFocus);
  }, [open, tab]);

  const updateField = useCallback(
    <K extends keyof JobFormData>(key: K, value: JobFormData[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
      if (key === 'company' || key === 'role' || key === 'dateApplied') {
        setErrors((prev) => ({ ...prev, [key]: undefined }));
      }
      // When status changes away from wishlist, auto-fill dateApplied if empty
      if (key === 'status' && value !== 'wishlist') {
        setForm((prev) => ({
          ...prev,
          [key]: value,
          dateApplied: prev.dateApplied || todayISO(),
        }));
        return;
      }
    },
    []
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { company?: string; role?: string; dateApplied?: string } = {};
    if (!form.company.trim()) newErrors.company = 'Company is required';
    if (!form.role.trim()) newErrors.role = 'Role is required';
    // dateApplied is mandatory for any status other than wishlist
    if (form.status !== 'wishlist' && !form.dateApplied) {
      newErrors.dateApplied = 'Date Applied is required for this status';
    }
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setSaving(true);
    try {
      await onSave(form, job?.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const filteredResumes = resumeOptions.filter((r) =>
    r.toLowerCase().includes(form.resumeUsed.toLowerCase())
  );

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/40 transition-opacity duration-theme"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-form-title"
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl transition-colors duration-theme dark:bg-card-dark sm:max-w-lg"
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-700">
          <h2 id="job-form-title" className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {job ? 'Edit Job' : 'Add New Job'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
            aria-label="Close panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex border-b border-gray-200 dark:border-gray-700">
          {(
            [
              { key: 'details' as const, label: 'Details', icon: FileText },
              { key: 'coverLetter' as const, label: 'Cover Letter', icon: PenLine },
              { key: 'history' as const, label: 'History', icon: Clock },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium transition-colors ${
                tab === key
                  ? 'border-b-2 border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {tab === 'details' && (
              <div className="space-y-4">
                {duplicateWarning && (
                  <div className="rounded-input border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
                    ⚠ You already have an open application at {form.company.trim()}. Still add?
                  </div>
                )}

                <Field label="Company" required error={errors.company}>
                  <input
                    ref={firstInputRef}
                    type="text"
                    value={form.company}
                    onChange={(e) => updateField('company', e.target.value)}
                    className={inputClass(errors.company)}
                    aria-invalid={!!errors.company}
                  />
                </Field>

                <Field label="Role" required error={errors.role}>
                  <input
                    type="text"
                    value={form.role}
                    onChange={(e) => updateField('role', e.target.value)}
                    className={inputClass(errors.role)}
                    aria-invalid={!!errors.role}
                  />
                </Field>

                <Field label="LinkedIn URL">
                  <input
                    type="url"
                    value={form.linkedinUrl}
                    onChange={(e) => updateField('linkedinUrl', e.target.value)}
                    placeholder="https://linkedin.com/..."
                    className={inputClass()}
                  />
                </Field>

                <Field label="Resume Used">
                  <div className="relative">
                    <input
                      type="text"
                      value={form.resumeUsed}
                      onChange={(e) => updateField('resumeUsed', e.target.value)}
                      onFocus={() => setShowResumeSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowResumeSuggestions(false), 150)}
                      placeholder="Type or select resume"
                      className={inputClass()}
                      list="resume-list"
                    />
                    <datalist id="resume-list">
                      {resumeOptions.map((r) => (
                        <option key={r} value={r} />
                      ))}
                    </datalist>
                    {showResumeSuggestions && filteredResumes.length > 0 && form.resumeUsed && (
                      <ul className="absolute left-0 right-0 top-full z-10 mt-1 max-h-32 overflow-y-auto rounded-input border border-gray-200 bg-white shadow-lg dark:border-gray-600 dark:bg-card-dark">
                        {filteredResumes.map((r) => (
                          <li key={r}>
                            <button
                              type="button"
                              className="w-full px-3 py-1.5 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700"
                              onMouseDown={() => {
                                updateField('resumeUsed', r);
                                setShowResumeSuggestions(false);
                              }}
                            >
                              {r}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label="Date Applied"
                    required={form.status !== 'wishlist'}
                    error={errors.dateApplied}
                  >
                    <input
                      type="date"
                      value={form.dateApplied}
                      onChange={(e) => updateField('dateApplied', e.target.value)}
                      className={inputClass(errors.dateApplied)}
                      aria-invalid={!!errors.dateApplied}
                      placeholder={form.status === 'wishlist' ? 'Optional' : ''}
                    />
                    {form.status === 'wishlist' && (
                      <p className="mt-1 text-xs text-gray-400">Optional for Wishlist</p>
                    )}
                  </Field>
                  <Field label="Next Follow-up">
                    <input
                      type="date"
                      value={form.nextFollowUpDate}
                      onChange={(e) => updateField('nextFollowUpDate', e.target.value)}
                      className={inputClass()}
                    />
                  </Field>
                </div>

                <Field label="Salary Range">
                  <input
                    type="text"
                    value={form.salaryRange}
                    onChange={(e) => updateField('salaryRange', e.target.value)}
                    placeholder="e.g. ₹25-30 LPA"
                    className={inputClass()}
                  />
                </Field>

                <Field label="Contact / Recruiter Name">
                  <input
                    type="text"
                    value={form.contactName}
                    onChange={(e) => updateField('contactName', e.target.value)}
                    className={inputClass()}
                  />
                </Field>

                <Field label="Priority">
                  <div className="flex gap-3">
                    {(['low', 'medium', 'high'] as JobPriority[]).map((p) => (
                      <label key={p} className="flex cursor-pointer items-center gap-1.5 text-sm capitalize">
                        <input
                          type="radio"
                          name="priority"
                          checked={form.priority === p}
                          onChange={() => updateField('priority', p)}
                          className="text-blue-600 focus:ring-blue-500"
                        />
                        {p}
                      </label>
                    ))}
                  </div>
                </Field>

                <Field label="Excitement Score">
                  <div className="flex gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => updateField('applicationScore', i + 1)}
                        className="rounded p-0.5"
                        aria-label={`Rate ${i + 1} stars`}
                      >
                        <Star
                          className={`h-6 w-6 transition-colors ${
                            i < form.applicationScore
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-gray-300 hover:text-amber-300 dark:text-gray-600'
                          }`}
                        />
                      </button>
                    ))}
                    {form.applicationScore > 0 && (
                      <button
                        type="button"
                        onClick={() => updateField('applicationScore', 0)}
                        className="ml-2 text-xs text-gray-400 hover:text-gray-600"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </Field>

                <Field label="Status">
                  <select
                    value={form.status}
                    onChange={(e) => updateField('status', e.target.value as JobStatus)}
                    className={inputClass()}
                  >
                    {COLUMNS.filter((col) => {
                      // If editing an existing 'applied' job, restrict to offer/rejected only
                      if (job && job.status === 'applied') {
                        return col.key === 'applied' || col.key === 'offer' || col.key === 'rejected';
                      }
                      return true;
                    }).map((col) => (
                      <option key={col.key} value={col.key}>
                        {STATUS_LABELS[col.key]}
                      </option>
                    ))}
                  </select>
                  {job && job.status === 'applied' && (
                    <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                      Applied jobs can only move to Offer or Rejected
                    </p>
                  )}
                </Field>

                <Field label="Notes">
                  <textarea
                    value={form.notes}
                    onChange={(e) => updateField('notes', e.target.value)}
                    rows={4}
                    className={inputClass()}
                  />
                </Field>
              </div>
            )}

            {tab === 'coverLetter' && (
              <div>
                <textarea
                  value={form.coverLetter}
                  onChange={(e) => updateField('coverLetter', e.target.value)}
                  rows={16}
                  placeholder="Paste your cover letter draft here…"
                  className={`${inputClass()} font-mono text-sm leading-relaxed`}
                />
                <p className="mt-2 text-right text-xs text-gray-400">
                  {countWord(form.coverLetter)} words
                </p>
              </div>
            )}

            {tab === 'history' && (
              <div className="space-y-3">
                {job && job.activityLog.length > 0 ? (
                  [...job.activityLog]
                    .sort((a, b) => b.timestamp - a.timestamp)
                    .map((entry) => (
                      <div
                        key={entry.id}
                        className="flex gap-3 rounded-input border border-gray-100 px-3 py-2 dark:border-gray-700"
                      >
                        <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                        <div>
                          <p className="text-sm text-gray-800 dark:text-gray-200">
                            {entry.message}
                          </p>
                          <p className="text-xs text-gray-400">
                            {formatActivityTimestamp(entry.timestamp)}
                          </p>
                        </div>
                      </div>
                    ))
                ) : (
                  <p className="text-sm text-gray-400">No activity recorded yet.</p>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-3 border-t border-gray-200 px-5 py-4 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-input border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-input bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving…' : job ? 'Save Changes' : 'Add Job'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
        {required && <span className="text-rose-500"> *</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
    </div>
  );
}

function inputClass(error?: string) {
  return `w-full rounded-input border px-3 py-2 text-sm text-gray-900 transition-colors focus:outline-none focus:ring-2 dark:bg-gray-800 dark:text-gray-100 ${
    error
      ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-100 dark:focus:ring-rose-900/30'
      : 'border-gray-200 focus:border-blue-400 focus:ring-blue-100 dark:border-gray-600 dark:focus:border-blue-500 dark:focus:ring-blue-900/30'
  }`;
}
