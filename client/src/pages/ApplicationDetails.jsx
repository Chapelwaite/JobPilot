import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  ListTodo,
  MessageSquarePlus,
  Pencil,
  Plus,
  StickyNote,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import Select from '../components/ui/Select.jsx';
import DatePicker from '../components/ui/DatePicker.jsx';
import Badge from '../components/ui/Badge.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import Modal from '../components/ui/Modal.jsx';
import Timeline from '../components/ui/Timeline.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { formatDate, formatDateTime } from '../utils/formatDate.js';
import { formatCurrency } from '../utils/formatCurrency.js';
import { resultColor, priorityColor, prettyEnum } from '../utils/statusColor.js';
import {
  INTERVIEW_TYPE_OPTIONS,
  PRIORITY_OPTIONS,
} from '../utils/constants.js';
import {
  getApplication,
  updateApplicationStatus,
} from '../api/applicationsApi.js';
import { createInterview } from '../api/interviewsApi.js';
import { createNote } from '../api/notesApi.js';
import { createTask, toggleTask } from '../api/tasksApi.js';
import { useToast } from '../hooks/useToast.js';

function SectionCard({ title, icon: Icon, action, children }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-200">
          {Icon ? <Icon className="h-4 w-4 text-slate-400" /> : null}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function DetailRow({ label, children }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-200">{children}</dd>
    </div>
  );
}

function ApplicationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [statusBusy, setStatusBusy] = useState(false);
  const [togglingTaskId, setTogglingTaskId] = useState(null);

  // Modal state.
  const [activeModal, setActiveModal] = useState(null); // 'interview' | 'note' | 'task' | null
  const [modalSubmitting, setModalSubmitting] = useState(false);
  const [interviewForm, setInterviewForm] = useState({
    type: 'HR_SCREEN',
    scheduledAt: '',
    durationMinutes: '',
    locationOrLink: '',
    interviewerName: '',
    notes: '',
  });
  const [noteForm, setNoteForm] = useState({ title: '', content: '' });
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    priority: 'MEDIUM',
  });
  const [modalErrors, setModalErrors] = useState({});

  const fetchApplication = useCallback(
    async ({ silent } = {}) => {
      if (!silent) {
        setLoading(true);
        setNotFound(false);
        setLoadError('');
      }
      try {
        const data = await getApplication(id);
        setApp(data);
      } catch (err) {
        if (err?.response?.status === 404) {
          setNotFound(true);
        } else {
          const message =
            err?.response?.data?.message || 'Failed to load application.';
          setLoadError(message);
          if (silent) showToast('error', message);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id, showToast]
  );

  useEffect(() => {
    fetchApplication();
  }, [fetchApplication]);

  async function handleStatusChange(status) {
    setStatusBusy(true);
    try {
      await updateApplicationStatus(id, status);
      showToast('success', `Marked as ${prettyEnum(status)}.`);
      await fetchApplication({ silent: true });
    } catch (err) {
      const message =
        err?.response?.data?.message || 'Failed to update status.';
      showToast('error', message);
    } finally {
      setStatusBusy(false);
    }
  }

  async function handleToggleTask(task) {
    setTogglingTaskId(task.id);
    try {
      await toggleTask(task.id, !task.isCompleted);
      await fetchApplication({ silent: true });
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to update task.';
      showToast('error', message);
    } finally {
      setTogglingTaskId(null);
    }
  }

  function openModal(kind) {
    setModalErrors({});
    setActiveModal(kind);
  }

  function closeModal() {
    if (modalSubmitting) return;
    setActiveModal(null);
    setModalErrors({});
    setInterviewForm({
      type: 'HR_SCREEN',
      scheduledAt: '',
      durationMinutes: '',
      locationOrLink: '',
      interviewerName: '',
      notes: '',
    });
    setNoteForm({ title: '', content: '' });
    setTaskForm({ title: '', description: '', dueDate: '', priority: 'MEDIUM' });
  }

  function dateOrNull(v) {
    if (!v) return null;
    const d = v instanceof Date ? v : new Date(v);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }

  async function handleAddInterview(e) {
    e.preventDefault();
    const errs = {};
    if (!interviewForm.scheduledAt) errs.scheduledAt = 'Date is required';
    if (Object.keys(errs).length) {
      setModalErrors(errs);
      return;
    }
    setModalSubmitting(true);
    try {
      const duration = interviewForm.durationMinutes
        ? Math.round(Number(interviewForm.durationMinutes))
        : null;
      await createInterview({
        applicationId: id,
        type: interviewForm.type,
        scheduledAt: dateOrNull(interviewForm.scheduledAt),
        durationMinutes: Number.isFinite(duration) ? duration : null,
        locationOrLink: interviewForm.locationOrLink.trim() || null,
        interviewerName: interviewForm.interviewerName.trim() || null,
        notes: interviewForm.notes.trim() || null,
      });
      showToast('success', 'Interview added.');
      setActiveModal(null);
      closeModal();
      await fetchApplication({ silent: true });
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to add interview.';
      showToast('error', message);
    } finally {
      setModalSubmitting(false);
    }
  }

  async function handleAddNote(e) {
    e.preventDefault();
    const errs = {};
    if (!noteForm.title.trim()) errs.title = 'Title is required';
    if (!noteForm.content.trim()) errs.content = 'Content is required';
    if (Object.keys(errs).length) {
      setModalErrors(errs);
      return;
    }
    setModalSubmitting(true);
    try {
      await createNote({
        applicationId: id,
        title: noteForm.title.trim(),
        content: noteForm.content.trim(),
      });
      showToast('success', 'Note added.');
      setActiveModal(null);
      closeModal();
      await fetchApplication({ silent: true });
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to add note.';
      showToast('error', message);
    } finally {
      setModalSubmitting(false);
    }
  }

  async function handleAddTask(e) {
    e.preventDefault();
    const errs = {};
    if (!taskForm.title.trim()) errs.title = 'Title is required';
    if (Object.keys(errs).length) {
      setModalErrors(errs);
      return;
    }
    setModalSubmitting(true);
    try {
      await createTask({
        applicationId: id,
        title: taskForm.title.trim(),
        description: taskForm.description.trim() || null,
        dueDate: dateOrNull(taskForm.dueDate),
        priority: taskForm.priority,
      });
      showToast('success', 'Task added.');
      setActiveModal(null);
      closeModal();
      await fetchApplication({ silent: true });
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to add task.';
      showToast('error', message);
    } finally {
      setModalSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" label="Loading application…" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="py-16">
        <EmptyState
          icon={FileText}
          title="Application not found"
          message="This application may have been deleted or never existed."
          action={
            <Button variant="secondary" onClick={() => navigate('/applications')}>
              Back to applications
            </Button>
          }
        />
      </div>
    );
  }

  if (loadError || !app) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-lg font-semibold text-slate-100">Unable to load</h1>
        <p className="mt-2 text-sm text-slate-400">
          {loadError || 'Something went wrong.'}
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="secondary" onClick={() => navigate('/applications')}>
            Back to applications
          </Button>
          <Button variant="primary" onClick={() => fetchApplication()}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const interviews = app.interviews || [];
  const contacts = app.contacts || [];
  const tasks = app.tasks || [];
  const appNotes = app.appNotes || [];
  const timelineEvents = app.timelineEvents || [];

  return (
    <div className="mx-auto max-w-5xl pb-12">
      {/* Header */}
      <div className="mb-6">
        <button
          type="button"
          onClick={() => navigate('/applications')}
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-400 transition-colors hover:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Applications
        </button>

        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold text-white">{app.jobTitle}</h1>
              <StatusBadge status={app.status} />
            </div>
            <p className="mt-1 text-sm text-slate-400">
              {app.companyName}
              {app.location ? ` · ${app.location}` : ''}
              {app.remoteType ? ` · ${prettyEnum(app.remoteType)}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate(`/applications/${id}/edit`)}
            >
              <Pencil className="h-4 w-4" />
              Edit
            </Button>
            <Button
              variant="success"
              size="sm"
              loading={statusBusy}
              disabled={app.status === 'OFFER'}
              onClick={() => handleStatusChange('OFFER')}
            >
              <Trophy className="h-4 w-4" />
              Mark as Offer
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={statusBusy}
              disabled={app.status === 'REJECTED'}
              onClick={() => handleStatusChange('REJECTED')}
            >
              <XCircle className="h-4 w-4" />
              Mark as Rejected
            </Button>
          </div>
        </div>

        {/* Quick-add bar */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => openModal('interview')}>
            <CalendarPlus className="h-4 w-4" />
            Add interview
          </Button>
          <Button variant="outline" size="sm" onClick={() => openModal('note')}>
            <MessageSquarePlus className="h-4 w-4" />
            Add note
          </Button>
          <Button variant="outline" size="sm" onClick={() => openModal('task')}>
            <Plus className="h-4 w-4" />
            Add task
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left column */}
        <div className="space-y-6 lg:col-span-2">
          {/* Overview */}
          <SectionCard title="Overview" icon={Building2}>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DetailRow label="Company">
                {app.company ? (
                  <Link
                    to="/companies"
                    className="text-indigo-400 transition-colors hover:text-indigo-300"
                  >
                    {app.company.name}
                  </Link>
                ) : (
                  app.companyName
                )}
              </DetailRow>
              <DetailRow label="Company website">
                {app.companyWebsite ? (
                  <a
                    href={app.companyWebsite}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-400 transition-colors hover:text-indigo-300"
                  >
                    Visit site
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  '—'
                )}
              </DetailRow>
              <DetailRow label="Job post">
                {app.jobPostUrl ? (
                  <a
                    href={app.jobPostUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-400 transition-colors hover:text-indigo-300"
                  >
                    Open posting
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  '—'
                )}
              </DetailRow>
              <DetailRow label="Employment">
                {prettyEnum(app.employmentType)}
              </DetailRow>
              <DetailRow label="Source">{prettyEnum(app.source)}</DetailRow>
              <DetailRow label="Salary">
                {formatCurrency(app.salaryMin, app.salaryMax, app.currency)}
              </DetailRow>
              <DetailRow label="Applied date">
                {formatDate(app.appliedDate)}
              </DetailRow>
              <DetailRow label="Next follow-up">
                {formatDate(app.nextFollowUpDate)}
              </DetailRow>
              <DetailRow label="CV version">
                {app.cvVersion ? (
                  <span>
                    {app.cvVersion.name}
                    {app.cvVersion.versionLabel
                      ? ` (${app.cvVersion.versionLabel})`
                      : ''}
                  </span>
                ) : (
                  '—'
                )}
              </DetailRow>
              <DetailRow label="Cover letter">
                {app.coverLetterUsed || '—'}
              </DetailRow>
            </dl>

            {app.notes ? (
              <div className="mt-5 border-t border-slate-800 pt-4">
                <dt className="mb-1 text-xs uppercase tracking-wide text-slate-500">
                  Notes
                </dt>
                <p className="whitespace-pre-wrap text-sm text-slate-300">
                  {app.notes}
                </p>
              </div>
            ) : null}
          </SectionCard>

          {/* Interviews */}
          <SectionCard
            title="Interviews"
            icon={CalendarClock}
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => openModal('interview')}
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
            }
          >
            {interviews.length === 0 ? (
              <p className="py-4 text-sm text-slate-400">
                No interviews scheduled yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-800">
                {interviews.map((iv) => (
                  <li
                    key={iv.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-200">
                        {prettyEnum(iv.type)}
                        {iv.interviewerName ? ` · ${iv.interviewerName}` : ''}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {formatDateTime(iv.scheduledAt)}
                        {iv.durationMinutes ? ` · ${iv.durationMinutes} min` : ''}
                        {iv.locationOrLink ? ` · ${iv.locationOrLink}` : ''}
                      </p>
                    </div>
                    <Badge color={resultColor(iv.result)}>
                      {prettyEnum(iv.result)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          {/* Tasks */}
          <SectionCard
            title="Tasks"
            icon={ListTodo}
            action={
              <Button variant="ghost" size="sm" onClick={() => openModal('task')}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            }
          >
            {tasks.length === 0 ? (
              <p className="py-4 text-sm text-slate-400">No tasks yet.</p>
            ) : (
              <ul className="divide-y divide-slate-800">
                {tasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggleTask(task)}
                        disabled={togglingTaskId === task.id}
                        className="mt-0.5 shrink-0 text-slate-400 transition-colors hover:text-indigo-400 disabled:opacity-50"
                        aria-label={
                          task.isCompleted ? 'Mark incomplete' : 'Mark complete'
                        }
                      >
                        {task.isCompleted ? (
                          <CheckCircle2 className="h-5 w-5 text-green-400" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`truncate text-sm font-medium ${
                            task.isCompleted
                              ? 'text-slate-500 line-through'
                              : 'text-slate-200'
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.dueDate ? (
                          <p className="mt-0.5 text-xs text-slate-400">
                            Due {formatDate(task.dueDate)}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <Badge color={priorityColor(task.priority)}>
                      {prettyEnum(task.priority)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          {/* Notes */}
          <SectionCard
            title="Notes"
            icon={StickyNote}
            action={
              <Button variant="ghost" size="sm" onClick={() => openModal('note')}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            }
          >
            {appNotes.length === 0 ? (
              <p className="py-4 text-sm text-slate-400">No notes yet.</p>
            ) : (
              <ul className="space-y-4">
                {appNotes.map((note) => (
                  <li
                    key={note.id}
                    className="rounded-lg border border-slate-800 bg-slate-900/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-200">
                        {note.title}
                      </p>
                      <span className="shrink-0 text-xs text-slate-500">
                        {formatDate(note.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-400">
                      {note.content}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Contacts */}
          <SectionCard title="Contacts" icon={Users}>
            {contacts.length === 0 ? (
              <p className="py-4 text-sm text-slate-400">
                No contacts linked yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-800">
                {contacts.map((contact) => (
                  <li key={contact.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-sm font-medium text-slate-200">
                      {contact.fullName}
                    </p>
                    {contact.role ? (
                      <p className="mt-0.5 text-xs text-slate-400">
                        {contact.role}
                      </p>
                    ) : null}
                    {contact.email ? (
                      <a
                        href={`mailto:${contact.email}`}
                        className="mt-0.5 block text-xs text-indigo-400 transition-colors hover:text-indigo-300"
                      >
                        {contact.email}
                      </a>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          {/* Timeline */}
          <SectionCard title="Timeline" icon={CalendarClock}>
            <Timeline events={timelineEvents} />
          </SectionCard>
        </div>
      </div>

      {/* Add interview modal */}
      <Modal
        open={activeModal === 'interview'}
        onClose={closeModal}
        title="Add interview"
        footer={
          <>
            <Button variant="ghost" onClick={closeModal} disabled={modalSubmitting}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleAddInterview}
              loading={modalSubmitting}
            >
              Add interview
            </Button>
          </>
        }
      >
        <form onSubmit={handleAddInterview} noValidate className="space-y-4">
          <Select
            label="Type"
            name="type"
            options={INTERVIEW_TYPE_OPTIONS}
            value={interviewForm.type}
            onChange={(e) =>
              setInterviewForm((p) => ({ ...p, type: e.target.value }))
            }
          />
          <DatePicker
            label="Scheduled date *"
            name="scheduledAt"
            value={interviewForm.scheduledAt}
            onChange={(e) => {
              setInterviewForm((p) => ({ ...p, scheduledAt: e.target.value }));
              setModalErrors((p) => ({ ...p, scheduledAt: undefined }));
            }}
            error={modalErrors.scheduledAt}
          />
          <Input
            label="Duration (minutes)"
            name="durationMinutes"
            type="number"
            min="0"
            placeholder="45"
            value={interviewForm.durationMinutes}
            onChange={(e) =>
              setInterviewForm((p) => ({ ...p, durationMinutes: e.target.value }))
            }
          />
          <Input
            label="Location or link"
            name="locationOrLink"
            placeholder="Google Meet / Office"
            value={interviewForm.locationOrLink}
            onChange={(e) =>
              setInterviewForm((p) => ({ ...p, locationOrLink: e.target.value }))
            }
          />
          <Input
            label="Interviewer name"
            name="interviewerName"
            placeholder="Jane Doe"
            value={interviewForm.interviewerName}
            onChange={(e) =>
              setInterviewForm((p) => ({ ...p, interviewerName: e.target.value }))
            }
          />
          <Textarea
            label="Notes"
            name="notes"
            rows={3}
            value={interviewForm.notes}
            onChange={(e) =>
              setInterviewForm((p) => ({ ...p, notes: e.target.value }))
            }
          />
        </form>
      </Modal>

      {/* Add note modal */}
      <Modal
        open={activeModal === 'note'}
        onClose={closeModal}
        title="Add note"
        footer={
          <>
            <Button variant="ghost" onClick={closeModal} disabled={modalSubmitting}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleAddNote}
              loading={modalSubmitting}
            >
              Add note
            </Button>
          </>
        }
      >
        <form onSubmit={handleAddNote} noValidate className="space-y-4">
          <Input
            label="Title *"
            name="title"
            placeholder="Recruiter call summary"
            value={noteForm.title}
            onChange={(e) => {
              setNoteForm((p) => ({ ...p, title: e.target.value }));
              setModalErrors((p) => ({ ...p, title: undefined }));
            }}
            error={modalErrors.title}
          />
          <Textarea
            label="Content *"
            name="content"
            rows={5}
            placeholder="What happened, next steps…"
            value={noteForm.content}
            onChange={(e) => {
              setNoteForm((p) => ({ ...p, content: e.target.value }));
              setModalErrors((p) => ({ ...p, content: undefined }));
            }}
            error={modalErrors.content}
          />
        </form>
      </Modal>

      {/* Add task modal */}
      <Modal
        open={activeModal === 'task'}
        onClose={closeModal}
        title="Add task"
        footer={
          <>
            <Button variant="ghost" onClick={closeModal} disabled={modalSubmitting}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleAddTask}
              loading={modalSubmitting}
            >
              Add task
            </Button>
          </>
        }
      >
        <form onSubmit={handleAddTask} noValidate className="space-y-4">
          <Input
            label="Title *"
            name="title"
            placeholder="Send thank-you email"
            value={taskForm.title}
            onChange={(e) => {
              setTaskForm((p) => ({ ...p, title: e.target.value }));
              setModalErrors((p) => ({ ...p, title: undefined }));
            }}
            error={modalErrors.title}
          />
          <Textarea
            label="Description"
            name="description"
            rows={3}
            value={taskForm.description}
            onChange={(e) =>
              setTaskForm((p) => ({ ...p, description: e.target.value }))
            }
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DatePicker
              label="Due date"
              name="dueDate"
              value={taskForm.dueDate}
              onChange={(e) =>
                setTaskForm((p) => ({ ...p, dueDate: e.target.value }))
              }
            />
            <Select
              label="Priority"
              name="priority"
              options={PRIORITY_OPTIONS}
              value={taskForm.priority}
              onChange={(e) =>
                setTaskForm((p) => ({ ...p, priority: e.target.value }))
              }
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default ApplicationDetails;
