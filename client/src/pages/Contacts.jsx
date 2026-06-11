import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Mail, Pencil, Phone, Plus, Trash2, Users } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import SearchFilterBar from '../components/ui/SearchFilterBar.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import {
  listContacts,
  createContact,
  updateContact,
  deleteContact,
} from '../api/contactsApi.js';
import { listCompanies } from '../api/companiesApi.js';
import { listApplications } from '../api/applicationsApi.js';
import { useToast } from '../hooks/useToast.js';
import { useDebounce } from '../hooks/useDebounce.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_REGEX = /^https?:\/\/[^\s.]+\.[^\s]{2,}$/i;

const EMPTY_FORM = {
  fullName: '',
  email: '',
  phone: '',
  role: '',
  linkedinUrl: '',
  companyId: '',
  applicationId: '',
  notes: '',
};

function Contacts() {
  const { showToast } = useToast();

  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);

  // Options for the company / application selects (loaded for the modal).
  const [companies, setCompanies] = useState([]);
  const [applications, setApplications] = useState([]);
  const [optionsLoaded, setOptionsLoaded] = useState(false);

  // Add / edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Delete confirm state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const params = {};
      const term = debouncedSearch.trim();
      if (term) params.search = term;
      const res = await listContacts(params);
      setContacts(res?.data ?? []);
    } catch (err) {
      const message =
        err?.response?.data?.message || 'Unable to load contacts. Please try again.';
      setLoadError(message);
      showToast('error', message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, showToast]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  // Lazily load companies + applications the first time the modal opens.
  const loadOptions = useCallback(async () => {
    if (optionsLoaded) return;
    try {
      const [companiesRes, applicationsRes] = await Promise.all([
        listCompanies({ limit: 200 }),
        listApplications({ limit: 200 }),
      ]);
      setCompanies(companiesRes?.data ?? []);
      setApplications(applicationsRes?.data ?? []);
      setOptionsLoaded(true);
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        'Unable to load companies and applications. Please try again.';
      showToast('error', message);
    }
  }, [optionsLoaded, showToast]);

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
    loadOptions();
  }

  function openEdit(contact) {
    setEditing(contact);
    setForm({
      fullName: contact.fullName || '',
      email: contact.email || '',
      phone: contact.phone || '',
      role: contact.role || '',
      linkedinUrl: contact.linkedinUrl || '',
      companyId: contact.companyId || '',
      applicationId: contact.applicationId || '',
      notes: contact.notes || '',
    });
    setFormErrors({});
    setModalOpen(true);
    loadOptions();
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
    if (!form.fullName.trim()) {
      next.fullName = 'Full name is required';
    }
    if (form.email.trim() && !EMAIL_REGEX.test(form.email.trim())) {
      next.email = 'Enter a valid email address';
    }
    if (form.linkedinUrl.trim() && !URL_REGEX.test(form.linkedinUrl.trim())) {
      next.linkedinUrl = 'Enter a valid URL (https://…)';
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  function buildPayload() {
    return {
      fullName: form.fullName.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      role: form.role.trim() || null,
      linkedinUrl: form.linkedinUrl.trim() || null,
      companyId: form.companyId || null,
      applicationId: form.applicationId || null,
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
        await updateContact(editing.id, payload);
        showToast('success', 'Contact updated');
      } else {
        await createContact(payload);
        showToast('success', 'Contact added');
      }
      setModalOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      setFormErrors({});
      await fetchContacts();
    } catch (err) {
      const message =
        err?.response?.data?.message || 'Unable to save contact. Please try again.';
      showToast('error', message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteContact(deleteTarget.id);
      showToast('success', 'Contact deleted');
      setDeleteTarget(null);
      await fetchContacts();
    } catch (err) {
      const message =
        err?.response?.data?.message || 'Unable to delete contact. Please try again.';
      showToast('error', message);
    } finally {
      setDeleting(false);
    }
  }

  const companyOptions = companies.map((c) => ({ value: c.id, label: c.name }));
  const applicationOptions = applications.map((a) => ({
    value: a.id,
    label: a.companyName ? `${a.jobTitle} — ${a.companyName}` : a.jobTitle,
  }));

  const columns = [
    {
      key: 'fullName',
      header: 'Full name',
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-slate-100">{row.fullName}</span>
          {row.linkedinUrl ? (
            <a
              href={row.linkedinUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="mt-0.5 inline-flex items-center gap-1 text-xs text-indigo-400 transition-colors hover:text-indigo-300"
            >
              LinkedIn
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : null}
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => row.role || <span className="text-slate-500">—</span>,
    },
    {
      key: 'email',
      header: 'Email',
      render: (row) =>
        row.email ? (
          <a
            href={`mailto:${row.email}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-slate-300 transition-colors hover:text-indigo-300"
          >
            <Mail className="h-3.5 w-3.5 text-slate-500" />
            {row.email}
          </a>
        ) : (
          <span className="text-slate-500">—</span>
        ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (row) =>
        row.phone ? (
          <a
            href={`tel:${row.phone}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-slate-300 transition-colors hover:text-indigo-300"
          >
            <Phone className="h-3.5 w-3.5 text-slate-500" />
            {row.phone}
          </a>
        ) : (
          <span className="text-slate-500">—</span>
        ),
    },
    {
      key: 'company',
      header: 'Company',
      render: (row) => row.company?.name || <span className="text-slate-500">—</span>,
    },
    {
      key: 'application',
      header: 'Application',
      render: (row) =>
        row.application?.jobTitle || <span className="text-slate-500">—</span>,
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
            aria-label={`Edit ${row.fullName}`}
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
            aria-label={`Delete ${row.fullName}`}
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
        <h1 className="text-2xl font-semibold text-white">Contacts</h1>
        <p className="text-sm text-slate-400">
          Recruiters, hiring managers, and referrals in your network.
        </p>
      </div>

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search contacts…"
        actions={
          <Button variant="primary" onClick={openAdd}>
            <Plus className="h-4 w-4" />
            Add contact
          </Button>
        }
      />

      {loadError && !loading ? (
        <div className="card">
          <EmptyState
            icon={Users}
            title="Couldn't load contacts"
            message={loadError}
            action={
              <Button variant="outline" onClick={fetchContacts}>
                Try again
              </Button>
            }
          />
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={contacts}
          loading={loading}
          emptyTitle={hasSearch ? 'No contacts found' : 'No contacts yet'}
          emptyMessage={
            hasSearch
              ? 'No contacts match your search. Try a different term.'
              : 'Add your first contact to start building your network.'
          }
        />
      )}

      {/* Add / Edit modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Edit contact' : 'Add contact'}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSubmit} loading={saving}>
              {editing ? 'Save changes' : 'Add contact'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Full name *"
            name="fullName"
            placeholder="Jane Doe"
            value={form.fullName}
            onChange={handleChange}
            error={formErrors.fullName}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Email"
              name="email"
              type="email"
              placeholder="jane@acme.com"
              value={form.email}
              onChange={handleChange}
              error={formErrors.email}
            />
            <Input
              label="Phone"
              name="phone"
              type="tel"
              placeholder="+1 555 123 4567"
              value={form.phone}
              onChange={handleChange}
            />
            <Input
              label="Role"
              name="role"
              placeholder="Senior Recruiter"
              value={form.role}
              onChange={handleChange}
            />
            <Input
              label="LinkedIn URL"
              name="linkedinUrl"
              type="url"
              placeholder="https://linkedin.com/in/janedoe"
              value={form.linkedinUrl}
              onChange={handleChange}
              error={formErrors.linkedinUrl}
            />
            <Select
              label="Company"
              name="companyId"
              placeholder="No company"
              options={companyOptions}
              value={form.companyId}
              onChange={handleChange}
            />
            <Select
              label="Application"
              name="applicationId"
              placeholder="No application"
              options={applicationOptions}
              value={form.applicationId}
              onChange={handleChange}
            />
          </div>
          <Textarea
            label="Notes"
            name="notes"
            rows={3}
            placeholder="How you met, follow-up reminders, anything useful…"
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
        title="Delete contact"
        message={
          deleteTarget ? `Delete "${deleteTarget.fullName}"? This can't be undone.` : ''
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

export default Contacts;
