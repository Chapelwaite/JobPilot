import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Download,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import SearchFilterBar from '../components/ui/SearchFilterBar.jsx';
import Select from '../components/ui/Select.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { useToast } from '../hooks/useToast.js';
import {
  listApplications,
  deleteApplication,
} from '../api/applicationsApi.js';
import { downloadReport } from '../api/reportsApi.js';
import { STATUS_OPTIONS, SOURCE_OPTIONS } from '../utils/constants.js';
import { formatDate } from '../utils/formatDate.js';
import { formatCurrency } from '../utils/formatCurrency.js';
import { prettyEnum } from '../utils/statusColor.js';

const ALL = '';
const PAGE_SIZE = 10;

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
];

const STATUS_FILTER_OPTIONS = [{ value: ALL, label: 'All statuses' }, ...STATUS_OPTIONS];
const SOURCE_FILTER_OPTIONS = [{ value: ALL, label: 'All sources' }, ...SOURCE_OPTIONS];

function Applications() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(ALL);
  const [source, setSource] = useState(ALL);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [exporting, setExporting] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 350);

  // Reset to first page whenever a filter/search/sort changes.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, source, sort]);

  // Filters sent to the API (also reused for the CSV export).
  const currentFilters = useMemo(() => {
    const f = {};
    if (debouncedSearch) f.search = debouncedSearch;
    if (status) f.status = status;
    if (source) f.source = source;
    f.sort = sort;
    return f;
  }, [debouncedSearch, status, source, sort]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    listApplications({ ...currentFilters, page, limit: PAGE_SIZE })
      .then((res) => {
        if (!active) return;
        setRows(res.data || []);
        if (res.pagination) setPagination(res.pagination);
      })
      .catch(() => {
        if (!active) return;
        setError('We could not load your applications. Please try again.');
        setRows([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentFilters, page]);

  const refetch = () => {
    setLoading(true);
    setError('');
    return listApplications({ ...currentFilters, page, limit: PAGE_SIZE })
      .then((res) => {
        setRows(res.data || []);
        if (res.pagination) setPagination(res.pagination);
      })
      .catch(() => {
        setError('We could not load your applications. Please try again.');
        setRows([]);
      })
      .finally(() => setLoading(false));
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadReport('applications', currentFilters);
      showToast('success', 'Export started — check your downloads.');
    } catch {
      showToast('error', 'Could not export applications.');
    } finally {
      setExporting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    setDeleting(true);
    try {
      await deleteApplication(confirmTarget.id);
      showToast('success', 'Application deleted.');
      setConfirmTarget(null);
      // If we just removed the last row on a page beyond the first, step back.
      if (rows.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await refetch();
      }
    } catch {
      showToast('error', 'Could not delete the application.');
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = pagination.totalPages || 1;
  const total = pagination.total || 0;

  const columns = [
    {
      key: 'jobTitle',
      header: 'Job title',
      render: (row) => (
        <span className="font-medium text-slate-100">{row.jobTitle}</span>
      ),
    },
    {
      key: 'companyName',
      header: 'Company',
      render: (row) => row.companyName || row.company?.name || '—',
    },
    {
      key: 'location',
      header: 'Location',
      render: (row) => row.location || '—',
    },
    {
      key: 'remoteType',
      header: 'Remote type',
      render: (row) => <Badge color="indigo">{prettyEnum(row.remoteType)}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'source',
      header: 'Source',
      render: (row) => prettyEnum(row.source) || '—',
    },
    {
      key: 'salary',
      header: 'Salary range',
      render: (row) => formatCurrency(row.salaryMin, row.salaryMax, row.currency),
    },
    {
      key: 'appliedDate',
      header: 'Applied date',
      render: (row) => formatDate(row.appliedDate),
    },
    {
      key: 'nextFollowUpDate',
      header: 'Next follow-up',
      render: (row) => formatDate(row.nextFollowUpDate),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div
          className="flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            title="View"
            aria-label="View application"
            onClick={() => navigate(`/applications/${row.id}`)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Edit"
            aria-label="Edit application"
            onClick={() => navigate(`/applications/${row.id}/edit`)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Delete"
            aria-label="Delete application"
            onClick={() => setConfirmTarget(row)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const showingFrom = total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const showingTo = Math.min(pagination.page * pagination.limit, total);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-white">Applications</h1>
        <p className="text-sm text-slate-400">
          Track and manage every role you have applied to.
        </p>
      </div>

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search job title or company…"
        actions={
          <>
            <Button variant="secondary" onClick={handleExport} loading={exporting}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button variant="primary" onClick={() => navigate('/applications/new')}>
              <Plus className="h-4 w-4" />
              Add application
            </Button>
          </>
        }
      >
        <Select
          name="status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={STATUS_FILTER_OPTIONS}
          className="w-full sm:w-44"
        />
        <Select
          name="source"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          options={SOURCE_FILTER_OPTIONS}
          className="w-full sm:w-44"
        />
        <Select
          name="sort"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          options={SORT_OPTIONS}
          className="w-full sm:w-36"
        />
      </SearchFilterBar>

      {error ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
          <p className="text-sm text-red-400">{error}</p>
          <Button variant="outline" onClick={refetch}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <DataTable
            columns={columns}
            data={rows}
            loading={loading}
            onRowClick={(row) => navigate(`/applications/${row.id}`)}
            emptyTitle="No applications found"
            emptyMessage="Try adjusting your filters, or add your first application to get started."
          />

          {!loading && rows.length > 0 ? (
            <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-sm text-slate-400">
                Showing <span className="text-slate-200">{showingFrom}</span>–
                <span className="text-slate-200">{showingTo}</span> of{' '}
                <span className="text-slate-200">{total}</span>
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <span className="text-sm text-slate-400">
                  Page <span className="text-slate-200">{pagination.page}</span> of{' '}
                  <span className="text-slate-200">{totalPages}</span>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={!!confirmTarget}
        title="Delete application"
        message={
          confirmTarget
            ? `Delete "${confirmTarget.jobTitle}" at ${
                confirmTarget.companyName || 'this company'
              }? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => (deleting ? null : setConfirmTarget(null))}
      />
    </div>
  );
}

export default Applications;
