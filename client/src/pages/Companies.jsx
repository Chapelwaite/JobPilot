import { useCallback, useEffect, useState } from 'react';
import { Building2, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import SearchFilterBar from '../components/ui/SearchFilterBar.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import {
  listCompanies,
  createCompany,
  updateCompany,
  deleteCompany,
} from '../api/companiesApi.js';
import { useToast } from '../hooks/useToast.js';
import { useDebounce } from '../hooks/useDebounce.js';

const URL_REGEX = /^https?:\/\/[^\s.]+\.[^\s]{2,}$/i;

const EMPTY_FORM = {
  name: '',
  website: '',
  industry: '',
  location: '',
  size: '',
  notes: '',
};

function Companies() {
  const { showToast } = useToast();

  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);

  // Add / edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null); // company being edited, or null when adding
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Delete confirm state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const params = {};
      const term = debouncedSearch.trim();
      if (term) params.search = term;
      const res = await listCompanies(params);
      setCompanies(res?.data ?? []);
    } catch (err) {
      const message =
        err?.response?.data?.message || 'Unable to load companies. Please try again.';
      setLoadError(message);
      showToast('error', message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, showToast]);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(company) {
    setEditing(company);
    setForm({
      name: company.name || '',
      website: company.website || '',
      industry: company.industry || '',
      location: company.location || '',
      size: company.size || '',
      notes: company.notes || '',
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function validate() {
    const next = {};
    if (!form.name.trim()) {
      next.name = 'Company name is required';
    }
    if (form.website.trim() && !URL_REGEX.test(form.website.trim())) {
      next.website = 'Enter a valid URL (https://example.com)';
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  // Build a payload, sending null for cleared optional fields.
  function buildPayload() {
    return {
      name: form.name.trim(),
      website: form.website.trim() || null,
      industry: form.industry.trim() || null,
      location: form.location.trim() || null,
      size: form.size.trim() || null,
      notes: form.notes.trim() || null,
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = buildPayload();
      if (editing) {
        await updateCompany(editing.id, payload);
        showToast('success', 'Company updated');
      } else {
        await createCompany(payload);
        showToast('success', 'Company added');
      }
      setModalOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      setFormErrors({});
      await fetchCompanies();
    } catch (err) {
      const message =
        err?.response?.data?.message || 'Unable to save company. Please try again.';
      showToast('error', message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCompany(deleteTarget.id);
      showToast('success', 'Company deleted');
      setDeleteTarget(null);
      await fetchCompanies();
    } catch (err) {
      const message =
        err?.response?.data?.message || 'Unable to delete company. Please try again.';
      showToast('error', message);
    } finally {
      setDeleting(false);
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-slate-100">{row.name}</span>
          {row.website ? (
            <a
              href={row.website}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="mt-0.5 inline-flex items-center gap-1 text-xs text-indigo-400 transition-colors hover:text-indigo-300"
            >
              {row.website.replace(/^https?:\/\//i, '')}
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : null}
        </div>
      ),
    },
    {
      key: 'industry',
      header: 'Industry',
      render: (row) => row.industry || <span className="text-slate-500">—</span>,
    },
    {
      key: 'location',
      header: 'Location',
      render: (row) => row.location || <span className="text-slate-500">—</span>,
    },
    {
      key: 'size',
      header: 'Size',
      render: (row) => row.size || <span className="text-slate-500">—</span>,
    },
    {
      key: 'applications',
      header: 'Applications',
      render: (row) => (
        <span className="inline-flex min-w-[1.5rem] justify-center rounded-md bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-300">
          {row._count?.applications ?? 0}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openEdit(row);
            }}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
            aria-label={`Edit ${row.name}`}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDeleteTarget(row);
            }}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400"
            aria-label={`Delete ${row.name}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const hasSearch = debouncedSearch.trim().length > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-white">Companies</h1>
        <p className="text-sm text-slate-400">
          Keep track of the companies you&apos;re applying to.
        </p>
      </div>

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search companies…"
        actions={
          <Button variant="primary" onClick={openAdd}>
            <Plus className="h-4 w-4" />
            Add company
          </Button>
        }
      />

      {loadError && !loading ? (
        <div className="card">
          <EmptyState
            icon={Building2}
            title="Couldn't load companies"
            message={loadError}
            action={
              <Button variant="outline" onClick={fetchCompanies}>
                Try again
              </Button>
            }
          />
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={companies}
          loading={loading}
          emptyTitle={hasSearch ? 'No companies found' : 'No companies yet'}
          emptyMessage={
            hasSearch
              ? 'No companies match your search. Try a different term.'
              : 'Add your first company to start organizing your applications.'
          }
        />
      )}

      {/* Add / Edit modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Edit company' : 'Add company'}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSubmit} loading={saving}>
              {editing ? 'Save changes' : 'Add company'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Name *"
            name="name"
            placeholder="Acme Inc."
            value={form.name}
            onChange={handleChange}
            error={formErrors.name}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Website"
              name="website"
              type="url"
              placeholder="https://acme.com"
              value={form.website}
              onChange={handleChange}
              error={formErrors.website}
            />
            <Input
              label="Industry"
              name="industry"
              placeholder="Software"
              value={form.industry}
              onChange={handleChange}
            />
            <Input
              label="Location"
              name="location"
              placeholder="Berlin, Germany"
              value={form.location}
              onChange={handleChange}
            />
            <Input
              label="Size"
              name="size"
              placeholder="51–200 employees"
              value={form.size}
              onChange={handleChange}
            />
          </div>
          <Textarea
            label="Notes"
            name="notes"
            rows={3}
            placeholder="Anything worth remembering about this company…"
            value={form.notes}
            onChange={handleChange}
          />
          {/* Hidden submit so Enter submits the form */}
          <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
        </form>
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete company"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.name}"? This won't delete its applications, but they'll be unlinked from this company.`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        loading={deleting}
      />
    </div>
  );
}

export default Companies;
