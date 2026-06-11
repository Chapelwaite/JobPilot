import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid, List, Plus } from 'lucide-react';
import KanbanBoard from '../components/kanban/KanbanBoard.jsx';
import Button from '../components/ui/Button.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { useToast } from '../hooks/useToast.js';
import {
  listApplications,
  updateApplicationStatus,
} from '../api/applicationsApi.js';

const BOARD_LIMIT = 500;

function Board() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    return listApplications({ limit: BOARD_LIMIT, sort: 'newest' })
      .then((res) => {
        setApplications(res.data || []);
      })
      .catch(() => {
        setError('We could not load your board. Please try again.');
        setApplications([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    listApplications({ limit: BOARD_LIMIT, sort: 'newest' })
      .then((res) => {
        if (active) setApplications(res.data || []);
      })
      .catch(() => {
        if (!active) return;
        setError('We could not load your board. Please try again.');
        setApplications([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleMove = async (id, newStatus) => {
    const previous = applications;
    // Optimistic update so the card moves immediately.
    setApplications((prev) =>
      prev.map((app) => (app.id === id ? { ...app, status: newStatus } : app)),
    );
    try {
      const updated = await updateApplicationStatus(id, newStatus);
      // Reconcile with the server response (e.g. updatedAt, normalized fields).
      setApplications((prev) =>
        prev.map((app) => (app.id === id ? { ...app, ...updated } : app)),
      );
      showToast('success', 'Status updated.');
    } catch {
      // Roll back on failure.
      setApplications(previous);
      showToast('error', 'Could not update status.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-white">Board</h1>
          <p className="text-sm text-slate-400">
            Drag your search forward — move applications across each stage.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate('/applications')}>
            <List className="h-4 w-4" />
            List view
          </Button>
          <Button variant="primary" onClick={() => navigate('/applications/new')}>
            <Plus className="h-4 w-4" />
            Add application
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="card p-12">
          <LoadingSpinner label="Loading board…" />
        </div>
      ) : error ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
          <p className="text-sm text-red-400">{error}</p>
          <Button variant="outline" onClick={load}>
            Try again
          </Button>
        </div>
      ) : applications.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={LayoutGrid}
            title="Your board is empty"
            message="Add your first application to start moving it through the pipeline."
            action={
              <Button variant="primary" onClick={() => navigate('/applications/new')}>
                <Plus className="h-4 w-4" />
                Add application
              </Button>
            }
          />
        </div>
      ) : (
        <KanbanBoard applications={applications} onMove={handleMove} />
      )}
    </div>
  );
}

export default Board;
