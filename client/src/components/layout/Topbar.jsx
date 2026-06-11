import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import Button from '../ui/Button.jsx';

const TITLE_MAP = [
  { match: '/dashboard', title: 'Dashboard' },
  { match: '/applications/new', title: 'New Application' },
  { match: '/applications', title: 'Applications' },
  { match: '/board', title: 'Board' },
  { match: '/companies', title: 'Companies' },
  { match: '/contacts', title: 'Contacts' },
  { match: '/interviews', title: 'Interviews' },
  { match: '/tasks', title: 'Tasks' },
  { match: '/notes', title: 'Notes' },
  { match: '/cv-versions', title: 'CV Versions' },
  { match: '/analytics', title: 'Analytics' },
  { match: '/reports', title: 'Reports' },
  { match: '/settings', title: 'Settings' },
];

function deriveTitle(pathname) {
  const found = TITLE_MAP.find((entry) => pathname.startsWith(entry.match));
  return found ? found.title : 'JobPilot';
}

function Topbar({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const title = deriveTitle(location.pathname);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-800 bg-slate-950/80 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-md p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-base font-semibold text-slate-100 sm:text-lg">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        {user?.fullName ? (
          <span className="hidden text-sm font-medium text-slate-300 sm:inline">
            {user.fullName}
          </span>
        ) : null}
        <Button variant="ghost" size="sm" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}

export default Topbar;
