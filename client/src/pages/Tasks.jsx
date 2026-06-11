import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckSquare, Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import Select from '../components/ui/Select.jsx';
import DatePicker from '../components/ui/DatePicker.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import Badge from '../components/ui/Badge.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import { listTasks, createTask, updateTask, deleteTask, toggleTask } from '../api/tasksApi.js';
import { listApplications } from '../api/applicationsApi.js';
import { PRIORITY_OPTIONS } from '../utils/constants.js';
import { formatDate } from '../utils/formatDate.js';
import { priorityColor, prettyEnum } from '../utils/statusColor.js';
import { useToast } from '../hooks/useToast.js';

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
  { value: 'overdue', label: 'Overdue' },
];

const PRIORITY_FILTER_OPTIONS = [{ value: '', label: 'All priorities' }, ...PRIORITY_OPTIONS];

const EMPTY_FORM = {
  title: '',
  description: '',
  dueDate: '',
  priority: 'MEDIUM',
  applicationId: '',
  isCompleted: false,
};

function appLabel(app) {
  if (!app) return null;
  return `${app.jobTitle} — ${app.companyName}`;
}

// A task is overdue when it has a due date in the past and is not completed.
function isOverdue(task) {
  if (task.isCompleted || !task.dueDate) return false;
  const due = new Date(task.dueDate);
  if (Number.isNaN(due.getTime())) return false;
  // Compare on the day boundary: due before the start of today counts as overdue.
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return due < startOfToday;
}

function Tasks() {
  const { showToast } = useToast();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('');

  // Applications for the optional select
  const [applications, setApplications] = useState([]);

  // Add/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Per-row toggle in-flight id
  const [togglingId, setTogglingId] = useState(null);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter === 'pending') params.completed = false;
      else if (statusFilter === 'completed') params.completed = true;
      else if (statusFilter === 'overdue') params.overdue = true;
      if (priorityFilter) params.priority = priorityFilter;
      const res = await listTasks(params);
      setTasks(res?.data ?? []);
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to load tasks.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await listApplications({ limit: 200, sort: '-createdAt' });
        if (active) setApplications(res?.data ?? []);
      } catch {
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

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(task) {
    setEditing(task);
    setForm({
      title: task.title || '',
      description: task.description || '',
      dueDate: task.dueDate || '',
      priority: task.priority || 'MEDIUM',
      applicationId: task.applicationId || task.application?.id || '',
      isCompleted: Boolean(task.isCompleted),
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
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setFormErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function validateForm() {
    const next = {};
    if (!form.title.trim()) next.title = 'Title is required';
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
      priority: form.priority,
      applicationId: form.applicationId || null,
      isCompleted: Boolean(form.isCompleted),
    };

    setSaving(true);
    try {
      if (editing) {
        await updateTask(editing.id, payload);
        showToast('success', 'Task updated.');
      } else {
        await createTask(payload);
        showToast('success', 'Task created.');
      }
      setModalOpen(false);
      setEditing(null);
      await fetchTasks();
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to save task.';
      showToast('error', message);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(task) {
    const nextCompleted = !task.isCompleted;
    setTogglingId(task.id);
    // Optimistic flip.
    setTasks((prev) =>
      prev.map((row) => (row.id === task.id ? { ...row, isCompleted: nextCompleted } : row)),
    );
    try {
      await toggleTask(task.id, nextCompleted);
      showToast('success', nextCompleted ? 'Task completed.' : 'Task reopened.');
      // If the current filter would hide the task now, refresh to keep the list correct.
      if (statusFilter === 'pending' || statusFilter === 'completed' || statusFilter === 'overdue') {
        await fetchTasks();
      }
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to update task.';
      showToast('error', message);
      // Roll back.
      setTasks((prev) =>
        prev.map((row) =>
          row.id === task.id ? { ...row, isCompleted: task.isCompleted } : row,
        ),
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTask(deleteTarget.id);
      showToast('success', 'Task deleted.');
      setDeleteTarget(null);
      await fetchTasks();
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to delete task.';
      showToast('error', message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
            <CheckSquare className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Tasks</h2>
            <p className="text-sm text-slate-400">
              Stay on top of follow-ups, prep work and to-dos.
            </p>
          </div>
        </div>
        <Button variant="primary" onClick={openAdd}>
          <Plus className="h-4 w-4" />
          New task
        </Button>
      </div>

      <div className="card flex flex-col gap-3 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                statusFilter === f.value
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <Select
          name="priorityFilter"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          options={PRIORITY_FILTER_OPTIONS}
          className="w-full sm:w-44"
          aria-label="Filter by priority"
        />
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
        >
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="card p-10">
          <LoadingSpinner label="Loading tasks…" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={CheckSquare}
            title="No tasks here"
            message="Create a task to track follow-ups, prep and deadlines."
            action={
              <Button variant="primary" onClick={openAdd}>
                <Plus className="h-4 w-4" />
                New task
              </Button>
            }
          />
        </div>
      ) : (
        <ul className="space-y-2">
          {tasks.map((task) => {
            const overdue = isOverdue(task);
            const label = appLabel(task.application);
            return (
              <li
                key={task.id}
                className="card flex items-start gap-3 p-4 transition-colors hover:border-slate-700"
              >
                <button
                  type="button"
                  onClick={() => handleToggle(task)}
                  disabled={togglingId === task.id}
                  aria-label={task.isCompleted ? 'Mark as not completed' : 'Mark as completed'}
                  aria-pressed={task.isCompleted}
                  className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border transition-colors ${
                    task.isCompleted
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-slate-600 bg-slate-900 hover:border-indigo-500'
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  {togglingId === task.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : task.isCompleted ? (
                    <CheckSquare className="h-3.5 w-3.5" />
                  ) : null}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-medium ${
                        task.isCompleted ? 'text-slate-500 line-through' : 'text-slate-100'
                      }`}
                    >
                      {task.title}
                    </span>
                    <Badge color={priorityColor(task.priority)}>
                      {prettyEnum(task.priority)}
                    </Badge>
                    {overdue ? <Badge color="red">Overdue</Badge> : null}
                  </div>

                  {task.description ? (
                    <p
                      className={`mt-1 text-sm ${
                        task.isCompleted ? 'text-slate-600' : 'text-slate-400'
                      }`}
                    >
                      {task.description}
                    </p>
                  ) : null}

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    {task.dueDate ? (
                      <span className={overdue ? 'font-medium text-red-400' : 'text-slate-400'}>
                        Due {formatDate(task.dueDate)}
                      </span>
                    ) : (
                      <span className="text-slate-500">No due date</span>
                    )}
                    {label ? <span className="text-slate-400">{label}</span> : null}
                  </div>
                </div>

                <div className="flex flex-shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEdit(task)}
                    aria-label="Edit task"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(task)}
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-4 w-4 text-red-400" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Add / Edit modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Edit task' : 'New task'}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSubmit} loading={saving}>
              {editing ? 'Save changes' : 'Create task'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            label="Title"
            name="title"
            placeholder="e.g. Follow up with recruiter"
            value={form.title}
            onChange={handleFormChange}
            error={formErrors.title}
          />

          <Textarea
            label="Description"
            name="description"
            rows={3}
            placeholder="Optional details…"
            value={form.description}
            onChange={handleFormChange}
            error={formErrors.description}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DatePicker
              label="Due date"
              name="dueDate"
              value={form.dueDate}
              onChange={handleFormChange}
            />
            <Select
              label="Priority"
              name="priority"
              value={form.priority}
              onChange={handleFormChange}
              options={PRIORITY_OPTIONS}
            />
          </div>

          <Select
            label="Application (optional)"
            name="applicationId"
            value={form.applicationId}
            onChange={handleFormChange}
            options={applicationOptions}
            placeholder="No application"
          />

          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              name="isCompleted"
              checked={form.isCompleted}
              onChange={handleFormChange}
              className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
            />
            Mark as completed
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete task"
        message={
          deleteTarget
            ? `Delete the task "${deleteTarget.title}"? This cannot be undone.`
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

export default Tasks;
