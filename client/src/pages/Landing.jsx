import { Link } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  CalendarClock,
  FileText,
  BellRing,
  StickyNote,
  BarChart3,
  Download,
  ArrowRight,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import Button from '../components/ui/Button.jsx';

const FEATURES = [
  {
    icon: Briefcase,
    title: 'Application tracker',
    description:
      'Log every role you apply to and watch it move from saved to offer with a clear status pipeline.',
  },
  {
    icon: Building2,
    title: 'Company CRM',
    description:
      'Keep company profiles, industries, and locations in one place so you always know who you are talking to.',
  },
  {
    icon: CalendarClock,
    title: 'Interview schedule',
    description:
      'Track HR screens, technical rounds, and finals with dates, links, and outcomes that never slip.',
  },
  {
    icon: FileText,
    title: 'CV version tracking',
    description:
      'Manage tailored resume versions per role and know exactly which one you sent for each application.',
  },
  {
    icon: BellRing,
    title: 'Follow-up reminders',
    description:
      'Never forget to nudge a recruiter again with due dates and prioritized follow-up tasks.',
  },
  {
    icon: StickyNote,
    title: 'Notes and contacts',
    description:
      'Capture recruiter contacts and rich notes tied to the right application or company.',
  },
  {
    icon: BarChart3,
    title: 'Job search analytics',
    description:
      'See response rates, interview conversion, and trends so you can refine your strategy.',
  },
  {
    icon: Download,
    title: 'CSV export',
    description:
      'Export applications, interviews, and tasks to CSV for backups or sharing in seconds.',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Add your applications',
    description:
      'Capture each role with company, salary range, source, and the CV version you used in just a few clicks.',
  },
  {
    number: '02',
    title: 'Track every stage',
    description:
      'Move applications across a Kanban board, schedule interviews, and set follow-up reminders so nothing falls through.',
  },
  {
    number: '03',
    title: 'Learn and improve',
    description:
      'Dive into analytics to see what is working, double down on the channels that convert, and land the offer.',
  },
];

const PREVIEW_STATS = [
  { label: 'Applications', value: '42', accent: 'text-indigo-400' },
  { label: 'Interviews', value: '7', accent: 'text-violet-400' },
  { label: 'Offers', value: '2', accent: 'text-green-400' },
  { label: 'Response rate', value: '38%', accent: 'text-amber-400' },
];

const PREVIEW_PIPELINE = [
  { stage: 'Saved', count: 12, width: 'w-full', bar: 'bg-slate-600' },
  { stage: 'Applied', count: 18, width: 'w-5/6', bar: 'bg-blue-500' },
  { stage: 'Screening', count: 6, width: 'w-2/3', bar: 'bg-purple-500' },
  { stage: 'Interview', count: 4, width: 'w-1/2', bar: 'bg-yellow-500' },
  { stage: 'Offer', count: 2, width: 'w-1/4', bar: 'bg-green-500' },
];

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-900/40">
        <Briefcase className="h-5 w-5 text-white" />
      </span>
      <span className="text-lg font-semibold tracking-tight text-white">JobPilot</span>
    </Link>
  );
}

function DashboardPreview() {
  return (
    <div className="relative">
      <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-tr from-indigo-600/20 via-violet-600/10 to-transparent blur-2xl" />
      <div className="card overflow-hidden p-5 shadow-2xl shadow-indigo-950/40">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-white">Dashboard</p>
            <p className="text-xs text-slate-400">Your job hunt at a glance</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-green-500/15 px-2.5 py-1 text-xs font-medium text-green-400">
            <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
            Live
          </span>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {PREVIEW_STATS.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-800 bg-slate-900/80 p-3"
            >
              <p className={`text-2xl font-semibold ${stat.accent}`}>{stat.value}</p>
              <p className="mt-0.5 text-xs text-slate-400">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-slate-400">
            Pipeline
          </p>
          <div className="space-y-2.5">
            {PREVIEW_PIPELINE.map((row) => (
              <div key={row.stage} className="flex items-center gap-3">
                <span className="w-20 shrink-0 text-xs text-slate-400">{row.stage}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                  <div className={`h-full rounded-full ${row.bar} ${row.width}`} />
                </div>
                <span className="w-6 shrink-0 text-right text-xs font-medium text-slate-300">
                  {row.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Landing() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      {/* Top nav */}
      <header className="sticky top-0 z-40 border-b border-slate-900/80 bg-slate-950/80 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/login">
              <Button variant="ghost" size="md">
                Login
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="md">
                Start Tracking
              </Button>
            </Link>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[480px] bg-gradient-to-b from-indigo-600/10 via-violet-600/5 to-transparent" />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/60 px-3 py-1 text-xs font-medium text-slate-300">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                Your personal job-search command center
              </span>
              <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
                Organize your job hunt like a pro.
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-400">
                Track every application, company, interview, and follow-up in one polished
                workspace — and use real analytics to land your next role faster.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/register">
                  <Button variant="primary" size="lg" className="w-full sm:w-auto">
                    Start Tracking
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">
                    Login
                  </Button>
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-400">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  Free to start
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  No credit card
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  Export anytime
                </span>
              </div>
            </div>

            <DashboardPreview />
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Everything you need to run your search
            </h2>
            <p className="mt-4 text-lg text-slate-400">
              JobPilot brings your applications, contacts, interviews, and insights together so
              you can focus on getting hired.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="card group p-5 transition-colors hover:border-slate-700"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 transition-colors group-hover:bg-indigo-500/20">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-white">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How it works */}
        <section className="border-y border-slate-900 bg-slate-900/30">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                How it works
              </h2>
              <p className="mt-4 text-lg text-slate-400">
                Get organized in three simple steps.
              </p>
            </div>

            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              {STEPS.map((step) => (
                <div key={step.number} className="card relative p-6">
                  <span className="text-4xl font-bold text-indigo-500/40">{step.number}</span>
                  <h3 className="mt-3 text-lg font-semibold text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-indigo-600/20 via-violet-600/10 to-slate-900/40 px-6 py-14 text-center sm:px-12">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-indigo-600/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-violet-600/20 blur-3xl" />
            <h2 className="relative text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to take control of your job hunt?
            </h2>
            <p className="relative mx-auto mt-4 max-w-xl text-lg text-slate-300">
              Start tracking your applications today and turn a chaotic search into a clear,
              data-driven plan.
            </p>
            <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/register">
                <Button variant="primary" size="lg" className="w-full sm:w-auto">
                  Start Tracking
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  Login
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <Logo />
          <p className="text-sm text-slate-500">
            &copy; {new Date().getFullYear()} JobPilot. Built for serious job seekers.
          </p>
          <div className="flex items-center gap-4 text-sm">
            <Link to="/login" className="text-slate-400 transition-colors hover:text-slate-200">
              Login
            </Link>
            <Link
              to="/register"
              className="text-slate-400 transition-colors hover:text-slate-200"
            >
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
