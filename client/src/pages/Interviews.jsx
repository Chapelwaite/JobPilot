import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarClock, Plus, Pencil, Trash2, ExternalLink } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import Select from '../components/ui/Select.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import Badge from '../components/ui/Badge.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import { listInterviews, createInterview, updateInterview, deleteInterview, updateInterviewResult } from '../api/interviewsApi.js';
import { listApplications } from '../api/applicationsApi.js';
import { INTERVIEW_TYPE_OPTIONS, INTERVIEW_RESULT_OPTIONS } from '../utils/constants.js';
import { formatDateTime } from '../utils/formatDate.js';
import { resultColor, prettyEnum } from '../utils/statusColor.js';
import { useToast } from '../hooks/useToast.js';

// Format a date value into the string a <input type="datetime-local"> expects:
// "YYYY-MM-DDTHH:MM" in the browser's local time. Empty string when invalid/null.
function toInputDateTime(value) {
  if (value === null || value === undefined || value === '') return '';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

const RESULT_FILTER_OPTIONS = [{ value: '', label: 'All results' }, ...INTERVIEW_RESULT_OPTIONS];
const TYPE_FILTER_OPTIONS = [{ value: '', label: 'All types' }, ...INTERVIEW_TYPE_OPTIONS];

const EMPTY_FORM = {
  applicationId: '',
  type: 'HR_SCREEN',
  scheduledAt: '',
  durationMinutes: '',
  locationOrLink: '',
  interviewerName: '',
  notes: '',
  result: 'PENDING',
};

function appLabel(app) {
  if (!app) return '—';
  return `${app.jobTitle} — ${app.companyName}`;
}

function isLink(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value.trim());
}

function Interviews() {
  const { showToast } = useToast();

  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [applicationFilter, setApplicationFilter] = useState('');
  const [resultFilter, setResultFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Applications used to populate the select(s)
  const [applications, setApplications] = useState([]);

  // Add/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null); // interview being edited or null
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Per-row "set result" in-flight id
  const [resultSavingId, setResultSavingId] = useState(null);

  const fetchInterviews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (applicationFilter) params.applicationId = applicationFilter;
      if (resultFilter) params.result = resultFilter;
      if (typeFilter) params.type = typeFilter;
      const res = await listInterviews(params);
      setInterviews(res?.data ?? []);
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to load interviews.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [applicationFilter, resultFilter, typeFilter]);

  useEffect(() => {
    fetchInterviews();
  }, [fetchInterviews]);

  // Load applications once for the select and the filter.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await listApplications({ limit: 200, sort: '-createdAt' });
        if (active) setApplications(res?.data ?? []);
      } catch {
        // Non-fatal: the modal select just stays empty; surfaced when user opens it.
        if (active) setApplications([]);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const applicationOptions = useMemo(
    () => applications.map((app) => ({ value: app.id, label: appLabel(app) })),
    [applications],
  );

  const applicationFilterOptions = useMemo(
    () => [{ value: '', label: 'All applications' }, ...applicationOptions],
    [applicationOptions],
  );

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(interview) {
    setEditing(interview);
    setForm({
      applicationId: interview.applicationId || interview.application?.id || '',
      type: interview.type || 'HR_SCREEN',
      scheduledAt: toInputDateTime(interview.scheduledAt),
      durationMinutes:
        interview.durationMinutes === null || interview.durationMinutes === undefined
          ? ''
          : String(interview.durationMinutes),
      locationOrLink: interview.locationOrLink || '',
      interviewerName: interview.interviewerName || '',
      notes: interview.notes || '',
      result: interview.result || 'PENDING',
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
  }

  function handleFormChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function validateForm() {
    const next = {};
    if (!form.applicationId) next.applicationId = 'Please select an application';
    if (!form.scheduledAt) next.scheduledAt = 'Scheduled date & time is required';
    if (form.durationMinutes !== '') {
      const n = Number(form.durationMinutes);
      if (!Number.isFinite(n) || n < 0) next.durationMinutes = 'Enter a valid number of minutes';
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      applicationId: form.applicationId,
      type: form.type,
      scheduledAt: new Date(form.scheduledAt).toISOString(),
      durationMinutes: form.durationMinutes === '' ? null : Number(form.durationMinutes),
      locationOrLink: form.locationOrLink.trim() || null,
      interviewerName: form.interviewerName.trim() || null,
      notes: form.notes.trim() || null,
      result: form.result,
    };

    setSaving(true);
    try {
      if (editing) {
        await updateInterview(editing.id, payload);
        showToast('success', 'Interview updated.');
      } else {
        await createInterview(payload);
        showToast('success', 'Interview scheduled.');
      }
      setModalOpen(false);
      setEditing(null);
      await fetchInterviews();
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to save interview.';
      showToast('error', message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSetResult(interview, result) {
    if (!result || result === interview.result) return;
    setResultSavingId(interview.id);
    // Optimistic update so the badge/select reflect the new value immediately.
    setInterviews((prev) =>
      prev.map((row) => (row.id === interview.id ? { ...row, result } : row)),
    );
    try {
      await updateInterviewResult(interview.id, result);
      showToast('success', `Result set to ${prettyEnum(result)}.`);
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to update result.';
      showToast('error', message);
      // Roll back on failure.
      setInterviews((prev) =>
        prev.map((row) => (row.id === interview.id ? { ...row, result: interview.result } : row)),
      );
    } finally {
      setResultSavingId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteInterview(deleteTarget.id);
      showToast('success', 'Interview deleted.');
      setDeleteTarget(null);
      await fetchInterviews();
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to delete interview.';
      showToast('error', message);
    } finally {
      setDeleting(false);
    }
  }

  const columns = [
    {
      key: 'application',
      header: 'Application',
      render: (row) => (
        <span className="font-medium text-slate-100">{appLabel(row.application)}</span>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (row) => <Badge color="indigo">{prettyEnum(row.type)}</Badge>,
    },
    {
      key: 'scheduledAt',
      header: 'Scheduled',
      render: (row) => (
        <span className="whitespace-nowrap text-slate-300">{formatDateTime(row.scheduledAt)}</span>
      ),
    },
    {
      key: 'durationMinutes',
      header: 'Duration',
      render: (row) =>
        row.durationMinutes ? (
          <span className="text-slate-300">{row.durationMinutes} min</span>
        ) : (
          <span className="text-slate-500">—</span>
        ),
    },
    {
      key: 'locationOrLink',
      header: 'Location / Link',
      render: (row) => {
        if (!row.locationOrLink) return <span className="text-slate-500">—</span>;
        if (isLink(row.locationOrLink)) {
          return (
            <a
              href={row.locationOrLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-indigo-400 transition-colors hover:text-indigo-300"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Join</span>
            </a>
          );
        }
        return <span className="text-slate-300">{row.locationOrLink}</span>;
      },
    },
    {
      key: 'interviewerName',
      header: 'Interviewer',
      render: (row) =>
        row.interviewerName ? (
          <span className="text-slate-300">{row.interviewerName}</span>
        ) : (
          <span className="text-slate-500">—</span>
        ),
    },
    {
      key: 'result',
      header: 'Result',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Badge color={resultColor(row.result)}>{prettyEnum(row.result)}</Badge>
          <select
            value={row.result}
            disabled={resultSavingId === row.id}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => {
              e.stopPropagation();
              handleSetResult(row, e.target.value);
            }}
            aria-label="Set result"
            className="input-base appearance-none py-1 text-xs"
          >
            {INTERVIEW_RESULT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              openEdit(row);
            }}
            aria-label="Edit interview"
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setDeleteTarget(row);
            }}
            aria-label="Delete interview"
          >
            <Trash2 className="h-4 w-4 text-red-400" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
            <CalendarClock className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Interviews</h2>
            <p className="text-sm text-slate-400">
              Track scheduled interviews, interviewers and outcomes.
            </p>
          </div>
        </div>
        <Button variant="primary" onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Schedule interview
        </Button>
      </div>

      <div className="card flex flex-col gap-3 p-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Select
          name="applicationFilter"
          value={applicationFilter}
          onChange={(e) => setApplicationFilter(e.target.value)}
          options={applicationFilterOptions}
          className="w-full sm:w-64"
          aria-label="Filter by application"
        />
        <Select
          name="typeFilter"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          options={TYPE_FILTER_OPTIONS}
          className="w-full sm:w-44"
          aria-label="Filter by type"
        />
        <Select
          name="resultFilter"
          value={resultFilter}
          onChange={(e) => setResultFilter(e.target.value)}
          options={RESULT_FILTER_OPTIONS}
          className="w-full sm:w-44"
          aria-label="Filter by result"
        />
        {(applicationFilter || typeFilter || resultFilter) ? (
          <Button
            variant="ghost"
            size="sm"
            className="sm:ml-auto"
            onClick={() => {
              setApplicationFilter('');
              setTypeFilter('');
              setResultFilter('');
            }}
          >
            Clear filters
          </Button>
        ) : null}
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
        >
          {error}
        </div>
      ) : null}

      <DataTable
        columns={columns}
        data={interviews}
        loading={loading}
        emptyTitle="No interviews yet"
        emptyMessage="Schedule your first interview to keep prep and outcomes in one place."
        onRowClick={openEdit}
      />

      {/* Add / Edit modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Edit interview' : 'Schedule interview'}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSubmit} loading={saving}>
              {editing ? 'Save changes' : 'Schedule'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Select
            label="Application"
            name="applicationId"
            value={form.applicationId}
            onChange={handleFormChange}
            options={applicationOptions}
            placeholder="Select an application…"
            error={formErrors.applicationId}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Type"
              name="type"
              value={form.type}
              onChange={handleFormChange}
              options={INTERVIEW_TYPE_OPTIONS}
              error={formErrors.type}
            />
            <Select
              label="Result"
              name="result"
              value={form.result}
              onChange={handleFormChange}
              options={INTERVIEW_RESULT_OPTIONS}
              error={formErrors.result}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="scheduledAt" className="label-base">
                Scheduled at
              </label>
              <input
                id="scheduledAt"
                name="scheduledAt"
                type="datetime-local"
                value={form.scheduledAt}
                onChange={handleFormChange}
                className={`input-base w-full ${
                  formErrors.scheduledAt ? 'border-red-500 focus:ring-red-500' : ''
                }`}
              />
              {formErrors.scheduledAt ? (
                <p className="mt-1 text-xs text-red-400">{formErrors.scheduledAt}</p>
              ) : null}
            </div>
            <Input
              label="Duration (minutes)"
              name="durationMinutes"
              type="number"
              min="0"
              step="5"
              placeholder="e.g. 45"
              value={form.durationMinutes}
              onChange={handleFormChange}
              error={formErrors.durationMinutes}
            />
          </div>

          <Input
            label="Location or link"
            name="locationOrLink"
            placeholder="Zoom link, office address, phone…"
            value={form.locationOrLink}
            onChange={handleFormChange}
            error={formErrors.locationOrLink}
          />

          <Input
            label="Interviewer name"
            name="interviewerName"
            placeholder="e.g. Jane Doe, Engineering Manager"
            value={form.interviewerName}
            onChange={handleFormChange}
            error={formErrors.interviewerName}
          />

          <Textarea
            label="Notes"
            name="notes"
            rows={4}
            placeholder="Prep notes, topics to cover, questions to ask…"
            value={form.notes}
            onChange={handleFormChange}
            error={formErrors.notes}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete interview"
        message={
          deleteTarget
            ? `Delete the ${prettyEnum(deleteTarget.type)} interview for ${appLabel(
                deleteTarget.application,
              )}? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => (deleting ? null : setDeleteTarget(null))}
        loading={deleting}
      />
    </div>
  );
}

export default Interviews;
