import { Link } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../hooks/useAuth.js';

function NotFound() {
  const { token } = useAuth();
  const destination = token ? '/dashboard' : '/';

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-12 text-center">
      <span className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400">
        <Compass className="h-8 w-8" />
      </span>

      <p className="text-sm font-semibold uppercase tracking-widest text-indigo-400">
        404
      </p>
      <h1 className="mt-2 text-3xl font-semibold text-white sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-sm text-slate-400">
        The page you&apos;re looking for doesn&apos;t exist or may have been moved.
        Let&apos;s get you back on track.
      </p>

      <Link to={destination} className="mt-8">
        <Button variant="primary" size="lg">
          <ArrowLeft className="h-4 w-4" />
          {token ? 'Back to dashboard' : 'Back home'}
        </Button>
      </Link>
    </div>
  );
}

export default NotFound;
