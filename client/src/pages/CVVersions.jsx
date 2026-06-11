import { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  FileText,
  ExternalLink,
  Star,
  Briefcase,
} from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import Badge from '../components/ui/Badge.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import {
  listCVVersions,
  createCVVersion,
  updateCVVersion,
  deleteCVVersion,
  setDefaultCVVersion,
} from '../api/cvVersionsApi.js';
import { useToast } from '../hooks/useToast.js';
import { formatDate } from '../utils/formatDate.js';

const EMPTY_FORM = {
  name: '',
  versionLabel: '',
  targetRole: '',
  fileUrl: '',
  notes: '',
  isDefault: false,
};

function CVVersions() {
  const { showToast } = useToast();

  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Track which row is mid "set default" request to disable its button.
  const [settingDefaultId, setSettingDefaultId] = useState(null);

  async function fetchVersions() {
    setLoading(true);
    setError('');
    try {
      const res = await listCVVersions();
      setVersions(res?.data ?? []);
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to load CV versions.';
      setError(message);
      showToast('error', message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchVersions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(version) {
    setEditing(version);
    setForm({
      name: version.name || '',
      versionLabel: version.versionLabel || '',
      targetRole: version.targetRole || '',
      fileUrl: version.fileUrl || '',
      notes: version.notes || '',
      isDefault: Boolean(version.isDefault),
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
    if (!form.name.trim()) next.name = 'Name is required';
    if (!form.versionLabel.trim()) next.versionLabel = 'Version label is required';
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      name: form.name.trim(),
      versionLabel: form.versionLabel.trim(),
      targetRole: form.targetRole.trim() || null,
      fileUrl: form.fileUrl.trim() || null,
      notes: form.notes.trim() || null,
      isDefault: form.isDefault,
    };

    setSaving(true);
    try {
      if (editing) {
        await updateCVVersion(editing.id, payload);
        showToast('success', 'CV version updated.');
      } else {
        await createCVVersion(payload);
        showToast('success', 'CV version created.');
      }
      setModalOpen(false);
      setEditing(null);
      await fetchVersions();
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to save CV version.';
      showToast('error', message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSetDefault(version) {
    if (version.isDefault) return;
    setSettingDefaultId(version.id);
    try {
      await setDefaultCVVersion(version.id);
      showToast('success', `"${version.name}" is now your default CV.`);
      await fetchVersions();
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to set default CV.';
      showToast('error', message);
    } finally {
      setSettingDefaultId(null);
    }
  }

  async function handleDelete() {
    if (!confirmTarget) return;
    setDeleting(true);
    try {
      await deleteCVVersion(confirmTarget.id);
      showToast('success', 'CV version deleted.');
      setConfirmTarget(null);
      await fetchVersions();
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to delete CV version.';
      showToast('error', message);
    } finally {
      setDeleting(false);
    }
  }

  function renderBody() {
    if (loading) {
      return (
        <div className="card p-12">
          <LoadingSpinner label="Loading CV versions…" />
        </div>
      );
    }

    if (error) {
      return (
        <div className="card">
          <EmptyState
            icon={FileText}
            title="Couldn't load CV versions"
            message={error}
            action={
              <Button variant="secondary" onClick={fetchVersions}>
                Try again
              </Button>
            }
          />
        </div>
      );
    }

    if (versions.length === 0) {
      return (
        <div className="card">
          <EmptyState
            icon={FileText}
            title="No CV versions yet"
            message="Add tailored resume versions and track which applications use each one."
            action={
              <Button onClick={openAdd}>
                <Plus className="h-4 w-4" />
                New CV version
              </Button>
            }
          />
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {versions.map((version) => {
          const appsCount = version._count?.applications ?? 0;
          return (
            <div key={version.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-slate-100">{version.name}</h3>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Badge color="blue">{version.versionLabel}</Badge>
                    {version.isDefault ? (
                      <Badge color="green">Default</Badge>
                    ) : null}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(version)}
                    className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
                    aria-label="Edit CV version"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmTarget(version)}
                    className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400"
                    aria-label="Delete CV version"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {version.targetRole ? (
                <p className="mt-3 text-sm text-slate-300">{version.targetRole}</p>
              ) : (
                <p className="mt-3 text-sm text-slate-500">No target role</p>
              )}

              {version.notes ? (
                <p className="mt-2 text-sm text-slate-400 line-clamp-3">{version.notes}</p>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Briefcase className="h-3.5 w-3.5" />
                  {appsCount} {appsCount === 1 ? 'application' : 'applications'}
                </span>
                {version.fileUrl ? (
                  <a
                    href={version.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-indigo-400 transition-colors hover:text-indigo-300"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    View file
                  </a>
                ) : null}
                <span className="ml-auto">{formatDate(version.updatedAt || version.createdAt)}</span>
              </div>

              <div className="mt-4 flex flex-1 items-end border-t border-slate-800 pt-4">
                <Button
                  variant={version.isDefault ? 'ghost' : 'outline'}
                  size="sm"
                  className="w-full"
                  disabled={version.isDefault}
                  loading={settingDefaultId === version.id}
                  onClick={() => handleSetDefault(version)}
                >
                  <Star
                    className={`h-4 w-4 ${version.isDefault ? 'fill-green-400 text-green-400' : ''}`}
                  />
                  {version.isDefault ? 'Default CV' : 'Set as default'}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-white">CV Versions</h1>
          <p className="text-sm text-slate-400">
            Manage tailored resume versions for different roles.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          New CV version
        </Button>
      </div>

      {renderBody()}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Edit CV version' : 'New CV version'}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} loading={saving}>
              {editing ? 'Save changes' : 'Create CV version'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Name"
              name="name"
              placeholder="Frontend Engineer Resume"
              value={form.name}
              onChange={handleFormChange}
              error={formErrors.name}
            />
            <Input
              label="Version label"
              name="versionLabel"
              placeholder="v2.1"
              value={form.versionLabel}
              onChange={handleFormChange}
              error={formErrors.versionLabel}
            />
          </div>
          <Input
            label="Target role"
            name="targetRole"
            placeholder="Senior Frontend Engineer"
            value={form.targetRole}
            onChange={handleFormChange}
          />
          <Input
            label="File URL"
            name="fileUrl"
            type="url"
            placeholder="https://drive.google.com/…"
            value={form.fileUrl}
            onChange={handleFormChange}
          />
          <Textarea
            label="Notes"
            name="notes"
            rows={4}
            placeholder="What's tailored in this version…"
            value={form.notes}
            onChange={handleFormChange}
          />
          <label className="flex items-center gap-2.5 text-sm text-slate-300">
            <input
              type="checkbox"
              name="isDefault"
              checked={form.isDefault}
              onChange={handleFormChange}
              className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0"
            />
            Set as default CV version
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Delete CV version"
        message={
          confirmTarget
            ? `Delete "${confirmTarget.name}"? Applications using it will keep their record but lose the link. This action cannot be undone.`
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

export default CVVersions;
