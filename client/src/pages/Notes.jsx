import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, StickyNote, Briefcase, Building2 } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import Select from '../components/ui/Select.jsx';
import Badge from '../components/ui/Badge.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import SearchFilterBar from '../components/ui/SearchFilterBar.jsx';
import { listNotes, createNote, updateNote, deleteNote } from '../api/notesApi.js';
import { listApplications } from '../api/applicationsApi.js';
import { listCompanies } from '../api/companiesApi.js';
import { useToast } from '../hooks/useToast.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { formatDate } from '../utils/formatDate.js';

const EMPTY_FORM = {
  title: '',
  content: '',
  tags: '',
  applicationId: '',
  companyId: '',
};

// Notes store tags as a JSON array; normalize whatever the API returns to an array.
function toTagArray(tags) {
  if (Array.isArray(tags)) return tags.filter((t) => typeof t === 'string' && t.trim());
  if (typeof tags === 'string') {
    return tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}

function Notes() {
  const { showToast } = useToast();

  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);

  // Option lists for the application / company selects in the modal.
  const [applications, setApplications] = useState([]);
  const [companies, setCompanies] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function fetchNotes() {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      const res = await listNotes(params);
      setNotes(res?.data ?? []);
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to load notes.';
      setError(message);
      showToast('error', message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchNotes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // Load select options once for the modal.
  useEffect(() => {
    let active = true;
    async function loadOptions() {
      try {
        const [appsRes, companiesRes] = await Promise.all([
          listApplications({ limit: 200, sort: 'createdAt:desc' }),
          listCompanies({ limit: 200 }),
        ]);
        if (!active) return;
        setApplications(appsRes?.data ?? []);
        setCompanies(companiesRes?.data ?? []);
      } catch {
        // Non-fatal: the selects simply stay empty if options fail to load.
      }
    }
    loadOptions();
    return () => {
      active = false;
    };
  }, []);

  const applicationOptions = applications.map((app) => ({
    value: app.id,
    label: `${app.jobTitle} — ${app.companyName}`,
  }));
  const companyOptions = companies.map((c) => ({ value: c.id, label: c.name }));

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(note) {
    setEditing(note);
    setForm({
      title: note.title || '',
      content: note.content || '',
      tags: toTagArray(note.tags).join(', '),
      applicationId: note.applicationId || '',
      companyId: note.companyId || '',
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
    if (!form.title.trim()) next.title = 'Title is required';
    if (!form.content.trim()) next.content = 'Content is required';
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      title: form.title.trim(),
      content: form.content.trim(),
      tags: toTagArray(form.tags),
      applicationId: form.applicationId || null,
      companyId: form.companyId || null,
    };

    setSaving(true);
    try {
      if (editing) {
        await updateNote(editing.id, payload);
        showToast('success', 'Note updated.');
      } else {
        await createNote(payload);
        showToast('success', 'Note created.');
      }
      setModalOpen(false);
      setEditing(null);
      await fetchNotes();
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to save note.';
      showToast('error', message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirmTarget) return;
    setDeleting(true);
    try {
      await deleteNote(confirmTarget.id);
      showToast('success', 'Note deleted.');
      setConfirmTarget(null);
      await fetchNotes();
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to delete note.';
      showToast('error', message);
    } finally {
      setDeleting(false);
    }
  }

  function renderBody() {
    if (loading) {
      return (
        <div className="card p-12">
          <LoadingSpinner label="Loading notes…" />
        </div>
      );
    }

    if (error) {
      return (
        <div className="card">
          <EmptyState
            icon={StickyNote}
            title="Couldn't load notes"
            message={error}
            action={
              <Button variant="secondary" onClick={fetchNotes}>
                Try again
              </Button>
            }
          />
        </div>
      );
    }

    if (notes.length === 0) {
      return (
        <div className="card">
          <EmptyState
            icon={StickyNote}
            title={debouncedSearch ? 'No matching notes' : 'No notes yet'}
            message={
              debouncedSearch
                ? 'Try a different search term.'
                : 'Capture research, prep, and follow-up details by creating your first note.'
            }
            action={
              !debouncedSearch ? (
                <Button onClick={openAdd}>
                  <Plus className="h-4 w-4" />
                  New note
                </Button>
              ) : null
            }
          />
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {notes.map((note) => {
          const tags = toTagArray(note.tags);
          const relatedApp = note.application;
          const relatedCompany = note.company;
          return (
            <div key={note.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold text-slate-100 line-clamp-2">{note.title}</h3>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(note)}
                    className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
                    aria-label="Edit note"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmTarget(note)}
                    className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400"
                    aria-label="Delete note"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="mt-2 whitespace-pre-line text-sm text-slate-400 line-clamp-4">
                {note.content}
              </p>

              {tags.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {tags.map((tag, i) => (
                    <Badge key={`${note.id}-tag-${i}`} color="indigo">
                      {tag}
                    </Badge>
                  ))}
                </div>
              ) : null}

              <div className="mt-4 flex flex-1 flex-col justify-end gap-1.5 border-t border-slate-800 pt-3 text-xs text-slate-500">
                {relatedApp ? (
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <Briefcase className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {relatedApp.jobTitle}
                      {relatedApp.companyName ? ` · ${relatedApp.companyName}` : ''}
                    </span>
                  </span>
                ) : null}
                {relatedCompany ? (
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <Building2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{relatedCompany.name}</span>
                  </span>
                ) : null}
                <span>{formatDate(note.updatedAt || note.createdAt)}</span>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-white">Notes</h1>
        <p className="text-sm text-slate-400">
          Keep research, interview prep, and reminders organized.
        </p>
      </div>

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search notes…"
        actions={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" />
            New note
          </Button>
        }
      />

      {renderBody()}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Edit note' : 'New note'}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} loading={saving}>
              {editing ? 'Save changes' : 'Create note'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Title"
            name="title"
            placeholder="Recruiter call summary"
            value={form.title}
            onChange={handleFormChange}
            error={formErrors.title}
          />
          <Textarea
            label="Content"
            name="content"
            rows={6}
            placeholder="What happened, key points, next steps…"
            value={form.content}
            onChange={handleFormChange}
            error={formErrors.content}
          />
          <Input
            label="Tags"
            name="tags"
            placeholder="research, follow-up, salary (comma-separated)"
            value={form.tags}
            onChange={handleFormChange}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Related application"
              name="applicationId"
              placeholder="None"
              options={applicationOptions}
              value={form.applicationId}
              onChange={handleFormChange}
            />
            <Select
              label="Related company"
              name="companyId"
              placeholder="None"
              options={companyOptions}
              value={form.companyId}
              onChange={handleFormChange}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Delete note"
        message={
          confirmTarget
            ? `Delete "${confirmTarget.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => (deleting ? null : setConfirmTarget(null))}
        loading={deleting}
      />
    </div>
  );
}

export default Notes;
