import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import Select from '../components/ui/Select.jsx';
import DatePicker from '../components/ui/DatePicker.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import {
  REMOTE_OPTIONS,
  EMPLOYMENT_OPTIONS,
  CURRENCY_OPTIONS,
  STATUS_OPTIONS,
  SOURCE_OPTIONS,
} from '../utils/constants.js';
import {
  getApplication,
  createApplication,
  updateApplication,
} from '../api/applicationsApi.js';
import { listCompanies } from '../api/companiesApi.js';
import { listCVVersions } from '../api/cvVersionsApi.js';
import { useToast } from '../hooks/useToast.js';

const EMPTY_FORM = {
  jobTitle: '',
  companyName: '',
  companyWebsite: '',
  jobPostUrl: '',
  location: '',
  remoteType: 'ONSITE',
  employmentType: 'FULL_TIME',
  salaryMin: '',
  salaryMax: '',
  currency: 'USD',
  status: 'SAVED',
  source: 'OTHER',
  appliedDate: '',
  nextFollowUpDate: '',
  companyId: '',
  cvVersionId: '',
  coverLetterUsed: '',
  notes: '',
};

// Lenient URL check: accepts http(s) URLs or bare domains.
const URL_REGEX = /^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/\S*)?$/i;

function isValidUrl(value) {
  if (!value || !value.trim()) return true;
  return URL_REGEX.test(value.trim());
}

function isValidSalary(value) {
  if (value === '' || value === null || value === undefined) return true;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0;
}

function ApplicationEditor() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [companies, setCompanies] = useState([]);
  const [cvVersions, setCvVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const companyOptions = useMemo(
    () => companies.map((c) => ({ value: c.id, label: c.name })),
    [companies]
  );

  const cvVersionOptions = useMemo(
    () =>
      cvVersions.map((cv) => ({
        value: cv.id,
        label: cv.versionLabel ? `${cv.name} (${cv.versionLabel})` : cv.name,
      })),
    [cvVersions]
  );

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        const requests = [listCompanies({ limit: 200 }), listCVVersions()];
        if (isEdit) requests.push(getApplication(id));

        const [companiesRes, cvRes, application] = await Promise.all(requests);

        if (!active) return;

        setCompanies(companiesRes?.data || []);
        setCvVersions(cvRes?.data || []);

        if (isEdit && application) {
          setForm({
            jobTitle: application.jobTitle || '',
            companyName: application.companyName || '',
            companyWebsite: application.companyWebsite || '',
            jobPostUrl: application.jobPostUrl || '',
            location: application.location || '',
            remoteType: application.remoteType || 'ONSITE',
            employmentType: application.employmentType || 'FULL_TIME',
            salaryMin:
              application.salaryMin === null || application.salaryMin === undefined
                ? ''
                : String(application.salaryMin),
            salaryMax:
              application.salaryMax === null || application.salaryMax === undefined
                ? ''
                : String(application.salaryMax),
            currency: application.currency || 'USD',
            status: application.status || 'SAVED',
            source: application.source || 'OTHER',
            appliedDate: application.appliedDate || '',
            nextFollowUpDate: application.nextFollowUpDate || '',
            companyId: application.companyId || '',
            cvVersionId: application.cvVersionId || '',
            coverLetterUsed: application.coverLetterUsed || '',
            notes: application.notes || '',
          });
        }
      } catch (err) {
        if (!active) return;
        const message =
          err?.response?.status === 404
            ? 'Application not found.'
            : err?.response?.data?.message || 'Failed to load. Please try again.';
        setLoadError(message);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function handleCompanyChange(e) {
    const companyId = e.target.value;
    const company = companies.find((c) => c.id === companyId);
    setForm((prev) => ({
      ...prev,
      companyId,
      // Convenience: fill blank fields from the selected company.
      companyName: prev.companyName || (company ? company.name : ''),
      companyWebsite:
        prev.companyWebsite || (company && company.website ? company.website : ''),
      location: prev.location || (company && company.location ? company.location : ''),
    }));
    setErrors((prev) => ({ ...prev, companyId: undefined }));
  }

  function validate() {
    const next = {};
    if (!form.jobTitle.trim()) next.jobTitle = 'Job title is required';
    if (!form.companyName.trim()) next.companyName = 'Company name is required';
    if (!isValidUrl(form.companyWebsite)) next.companyWebsite = 'Enter a valid URL';
    if (!isValidUrl(form.jobPostUrl)) next.jobPostUrl = 'Enter a valid URL';
    if (!isValidSalary(form.salaryMin)) next.salaryMin = 'Enter a positive number';
    if (!isValidSalary(form.salaryMax)) next.salaryMax = 'Enter a positive number';
    if (
      isValidSalary(form.salaryMin) &&
      isValidSalary(form.salaryMax) &&
      form.salaryMin !== '' &&
      form.salaryMax !== '' &&
      Number(form.salaryMax) < Number(form.salaryMin)
    ) {
      next.salaryMax = 'Max must be greater than or equal to min';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function buildPayload() {
    const trimOrNull = (v) => {
      const t = (v || '').trim();
      return t === '' ? null : t;
    };
    const intOrNull = (v) => {
      if (v === '' || v === null || v === undefined) return null;
      const n = Number(v);
      return Number.isFinite(n) ? Math.round(n) : null;
    };
    const dateOrNull = (v) => {
      if (!v) return null;
      const d = v instanceof Date ? v : new Date(v);
      return Number.isNaN(d.getTime()) ? null : d.toISOString();
    };

    return {
      jobTitle: form.jobTitle.trim(),
      companyName: form.companyName.trim(),
      companyWebsite: trimOrNull(form.companyWebsite),
      jobPostUrl: trimOrNull(form.jobPostUrl),
      location: trimOrNull(form.location),
      remoteType: form.remoteType,
      employmentType: form.employmentType,
      salaryMin: intOrNull(form.salaryMin),
      salaryMax: intOrNull(form.salaryMax),
      currency: form.currency,
      status: form.status,
      source: form.source,
      appliedDate: dateOrNull(form.appliedDate),
      nextFollowUpDate: dateOrNull(form.nextFollowUpDate),
      companyId: form.companyId || null,
      cvVersionId: form.cvVersionId || null,
      coverLetterUsed: trimOrNull(form.coverLetterUsed),
      notes: trimOrNull(form.notes),
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) {
      showToast('error', 'Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = buildPayload();
      let result;
      if (isEdit) {
        result = await updateApplication(id, payload);
        showToast('success', 'Application updated.');
      } else {
        result = await createApplication(payload);
        showToast('success', 'Application created.');
      }
      const newId = result?.id || id;
      navigate(newId ? `/applications/${newId}` : '/applications');
    } catch (err) {
      // Map backend Zod field errors onto the form if present.
      const fieldErrors = err?.response?.data?.errors;
      if (Array.isArray(fieldErrors) && fieldErrors.length) {
        const mapped = {};
        fieldErrors.forEach((fe) => {
          if (fe?.field) mapped[fe.field] = fe.message;
        });
        setErrors((prev) => ({ ...prev, ...mapped }));
      }
      const message =
        err?.response?.data?.message || 'Failed to save application. Please try again.';
      showToast('error', message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleCancel() {
    if (isEdit) {
      navigate(`/applications/${id}`);
    } else {
      navigate('/applications');
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" label="Loading…" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-lg font-semibold text-slate-100">Unable to load</h1>
        <p className="mt-2 text-sm text-slate-400">{loadError}</p>
        <div className="mt-6">
          <Button variant="secondary" onClick={() => navigate('/applications')}>
            Back to applications
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl pb-12">
      <div className="mb-6 flex items-center gap-3">
        <button
          type="button"
          onClick={handleCancel}
          className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-xl font-semibold text-white">
            {isEdit ? 'Edit application' : 'New application'}
          </h1>
          <p className="text-sm text-slate-400">
            {isEdit
              ? 'Update the details of this application.'
              : 'Track a new role you are applying to.'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Core */}
        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Role
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Job title *"
              name="jobTitle"
              placeholder="Senior Frontend Engineer"
              value={form.jobTitle}
              onChange={handleChange}
              error={errors.jobTitle}
            />
            <Input
              label="Company name *"
              name="companyName"
              placeholder="Acme Inc."
              value={form.companyName}
              onChange={handleChange}
              error={errors.companyName}
            />
            <Input
              label="Company website"
              name="companyWebsite"
              placeholder="https://acme.com"
              value={form.companyWebsite}
              onChange={handleChange}
              error={errors.companyWebsite}
            />
            <Input
              label="Job post URL"
              name="jobPostUrl"
              placeholder="https://jobs.acme.com/123"
              value={form.jobPostUrl}
              onChange={handleChange}
              error={errors.jobPostUrl}
            />
            <Input
              label="Location"
              name="location"
              placeholder="Berlin, Germany"
              value={form.location}
              onChange={handleChange}
              error={errors.location}
            />
            <Select
              label="Remote type"
              name="remoteType"
              options={REMOTE_OPTIONS}
              value={form.remoteType}
              onChange={handleChange}
            />
            <Select
              label="Employment type"
              name="employmentType"
              options={EMPLOYMENT_OPTIONS}
              value={form.employmentType}
              onChange={handleChange}
            />
          </div>
        </section>

        {/* Compensation */}
        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Compensation
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Salary min"
              name="salaryMin"
              type="number"
              min="0"
              placeholder="60000"
              value={form.salaryMin}
              onChange={handleChange}
              error={errors.salaryMin}
            />
            <Input
              label="Salary max"
              name="salaryMax"
              type="number"
              min="0"
              placeholder="90000"
              value={form.salaryMax}
              onChange={handleChange}
              error={errors.salaryMax}
            />
            <Select
              label="Currency"
              name="currency"
              options={CURRENCY_OPTIONS}
              value={form.currency}
              onChange={handleChange}
            />
          </div>
        </section>

        {/* Tracking */}
        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Tracking
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Status"
              name="status"
              options={STATUS_OPTIONS}
              value={form.status}
              onChange={handleChange}
            />
            <Select
              label="Source"
              name="source"
              options={SOURCE_OPTIONS}
              value={form.source}
              onChange={handleChange}
            />
            <DatePicker
              label="Applied date"
              name="appliedDate"
              value={form.appliedDate}
              onChange={handleChange}
            />
            <DatePicker
              label="Next follow-up date"
              name="nextFollowUpDate"
              value={form.nextFollowUpDate}
              onChange={handleChange}
            />
            <Select
              label="Company"
              name="companyId"
              options={companyOptions}
              placeholder="None"
              value={form.companyId}
              onChange={handleCompanyChange}
            />
            <Select
              label="CV version"
              name="cvVersionId"
              options={cvVersionOptions}
              placeholder="None"
              value={form.cvVersionId}
              onChange={handleChange}
            />
          </div>
        </section>

        {/* Extras */}
        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Notes
          </h2>
          <div className="grid grid-cols-1 gap-4">
            <Input
              label="Cover letter used"
              name="coverLetterUsed"
              placeholder="e.g. Tailored v2 / link to doc"
              value={form.coverLetterUsed}
              onChange={handleChange}
            />
            <Textarea
              label="Notes"
              name="notes"
              rows={5}
              placeholder="Anything worth remembering about this role…"
              value={form.notes}
              onChange={handleChange}
            />
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <Button variant="ghost" onClick={handleCancel} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            <Save className="h-4 w-4" />
            {isEdit ? 'Save changes' : 'Create application'}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default ApplicationEditor;
