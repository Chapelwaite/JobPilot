import { useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  CalendarCheck,
  ListChecks,
  Filter,
} from 'lucide-react';
import DatePicker from '../components/ui/DatePicker.jsx';
import Select from '../components/ui/Select.jsx';
import Button from '../components/ui/Button.jsx';
import { downloadReport } from '../api/reportsApi.js';
import { useToast } from '../hooks/useToast.js';
import { STATUS_OPTIONS } from '../utils/constants.js';

// Status filter: "All" plus every application status.
const STATUS_FILTER_OPTIONS = [{ value: '', label: 'All statuses' }, ...STATUS_OPTIONS];

// One export card per CSV report. `note` mentions which filters apply so users
// know the status filter only affects applications.
const EXPORTS = [
  {
    type: 'applications',
    title: 'Export Applications CSV',
    description:
      'Every application with company, role, status, source, salary range and key dates.',
    note: 'Honors the date range and status filter.',
    icon: FileSpreadsheet,
    accent: 'bg-indigo-500/15 text-indigo-400',
  },
  {
    type: 'interviews',
    title: 'Export Interviews CSV',
    description:
      'All scheduled interviews with type, date/time, interviewer, result and the linked application.',
    note: 'Honors the date range (by scheduled date).',
    icon: CalendarCheck,
    accent: 'bg-violet-500/15 text-violet-400',
  },
  {
    type: 'tasks',
    title: 'Export Tasks CSV',
    description:
      'Your follow-ups and to-dos with due date, priority, completion status and the related application.',
    note: 'Honors the date range (by due date).',
    icon: ListChecks,
    accent: 'bg-green-500/15 text-green-400',
  },
];

function Reports() {
  const { showToast } = useToast();

  const [filters, setFilters] = useState({ startDate: '', endDate: '', status: '' });
  // Track which export is currently downloading so only that button spins.
  const [downloading, setDownloading] = useState('');
  const [rangeError, setRangeError] = useState('');

  const handleChange = (key) => (e) => {
    setFilters((prev) => ({ ...prev, [key]: e.target.value }));
    if (key === 'startDate' || key === 'endDate') setRangeError('');
  };

  const handleReset = () => {
    setFilters({ startDate: '', endDate: '', status: '' });
    setRangeError('');
  };

  const handleExport = async (type) => {
    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      setRangeError('Start date must be on or before the end date.');
      showToast('error', 'Please fix the date range before exporting.');
      return;
    }

    // Only include non-empty params so we don't send blank query values.
    const params = {};
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;
    if (filters.status) params.status = filters.status;

    setDownloading(type);
    try {
      await downloadReport(type, params);
      showToast('success', `Your ${type} report is downloading.`);
    } catch (err) {
      showToast(
        'error',
        err?.response?.data?.message || `We could not export your ${type} report. Please try again.`
      );
    } finally {
      setDownloading('');
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-slate-100">Reports</h1>
        <p className="mt-1 text-sm text-slate-400">
          Export your data to CSV. Set an optional date range and status filter, then choose a report.
        </p>
      </header>

      {/* Filters */}
      <section className="card p-5">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-200">
          <Filter className="h-4 w-4 text-slate-400" />
          Filters
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DatePicker
            label="Start date"
            name="startDate"
            value={filters.startDate}
            onChange={handleChange('startDate')}
            error={rangeError}
          />
          <DatePicker
            label="End date"
            name="endDate"
            value={filters.endDate}
            onChange={handleChange('endDate')}
          />
          <Select
            label="Status"
            name="status"
            value={filters.status}
            onChange={handleChange('status')}
            options={STATUS_FILTER_OPTIONS}
          />
          <div className="flex items-end">
            <Button variant="outline" className="w-full" onClick={handleReset}>
              Reset filters
            </Button>
          </div>
        </div>
        {rangeError ? <p className="mt-3 text-xs text-red-400">{rangeError}</p> : null}
        <p className="mt-3 text-xs text-slate-500">
          Leave the date range empty to export all records. The status filter applies to the
          applications export.
        </p>
      </section>

      {/* Export cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {EXPORTS.map(({ type, title, description, note, icon: Icon, accent }) => (
          <div key={type} className="card flex flex-col p-5">
            <div className="flex items-start gap-4">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accent}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
                <p className="mt-1 text-sm text-slate-400">{description}</p>
              </div>
            </div>
            <p className="mt-4 text-xs text-slate-500">{note}</p>
            <div className="mt-5 flex-1" />
            <Button
              className="w-full"
              loading={downloading === type}
              disabled={downloading !== '' && downloading !== type}
              onClick={() => handleExport(type)}
            >
              <Download className="h-4 w-4" />
              {downloading === type ? 'Preparing…' : 'Download CSV'}
            </Button>
          </div>
        ))}
      </section>
    </div>
  );
}

export default Reports;
