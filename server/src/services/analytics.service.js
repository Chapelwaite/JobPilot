import prisma from '../config/prisma.js';

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

// Status buckets used by the contract's metric definitions (§5).
const RESPONDED_STATUSES = ['SCREENING', 'INTERVIEW', 'TECHNICAL_TEST', 'OFFER'];
const RESPONSE_DENOMINATOR_STATUSES = [
  'APPLIED',
  'SCREENING',
  'INTERVIEW',
  'TECHNICAL_TEST',
  'OFFER',
  'REJECTED',
  'WITHDRAWN',
];

// Round to an integer percentage, guarding divide-by-zero to 0.
const pct = (numerator, denominator) => {
  if (!denominator) return 0;
  return Math.round((numerator / denominator) * 100);
};

// Count how many applications fall into a set of statuses.
const countByStatuses = (applications, statuses) =>
  applications.filter((a) => statuses.includes(a.status)).length;

// Format a Date as a local YYYY-MM-DD day key.
const toDayKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// Compute the [start, end) bounds of the current ISO week (Mon 00:00 -> next Mon 00:00).
const currentIsoWeekRange = (now = new Date()) => {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  // getDay(): 0=Sun..6=Sat. ISO week starts Monday.
  const day = start.getDay();
  const diffToMonday = day === 0 ? 6 : day - 1;
  start.setDate(start.getDate() - diffToMonday);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return { start, end };
};

// Compute the ISO week year + week number for a date and return a "2026-W18" label.
const isoWeekLabel = (date) => {
  // Copy and shift to Thursday of the current week to determine the ISO year.
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const isoYear = d.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${isoYear}-W${String(weekNo).padStart(2, '0')}`;
};

// Load every application + interview + note for a user in a single pass each.
const loadUserData = async (userId) => {
  const [applications, interviews, notes] = await Promise.all([
    prisma.application.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.interview.findMany({
      where: { userId },
      orderBy: { scheduledAt: 'asc' },
    }),
    prisma.note.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    }),
  ]);
  return { applications, interviews, notes };
};

// ---------------------------------------------------------------------------
// Reusable aggregations (shared between /charts and /insights)
// ---------------------------------------------------------------------------

// applicationsByStatus: [{ status, count }] — only statuses that actually occur.
const buildApplicationsByStatus = (applications) => {
  const counts = new Map();
  for (const app of applications) {
    counts.set(app.status, (counts.get(app.status) || 0) + 1);
  }
  return [...counts.entries()].map(([status, count]) => ({ status, count }));
};

// applicationsBySource: [{ source, count }].
const buildApplicationsBySource = (applications) => {
  const counts = new Map();
  for (const app of applications) {
    counts.set(app.source, (counts.get(app.source) || 0) + 1);
  }
  return [...counts.entries()].map(([source, count]) => ({ source, count }));
};

// applicationsOverTime: [{ date, count }] grouped by day (appliedDate || createdAt),
// covering the last ~12 weeks (84 days), ascending, with zero-filled gaps.
const buildApplicationsOverTime = (applications, now = new Date()) => {
  const windowStart = new Date(now);
  windowStart.setHours(0, 0, 0, 0);
  windowStart.setDate(windowStart.getDate() - 7 * 12); // ~12 weeks back

  // Pre-seed every day in the window with 0 so the chart has no holes.
  const buckets = new Map();
  const cursor = new Date(windowStart);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  while (cursor <= today) {
    buckets.set(toDayKey(cursor), 0);
    cursor.setDate(cursor.getDate() + 1);
  }

  for (const app of applications) {
    const when = app.appliedDate || app.createdAt;
    if (!when) continue;
    const day = new Date(when);
    day.setHours(0, 0, 0, 0);
    if (day < windowStart || day > today) continue;
    const key = toDayKey(day);
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }

  return [...buckets.entries()]
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
};

// interviewsPerWeek: [{ week, count }] grouped by ISO week label, ascending.
const buildInterviewsPerWeek = (interviews) => {
  const counts = new Map();
  for (const interview of interviews) {
    if (!interview.scheduledAt) continue;
    const label = isoWeekLabel(new Date(interview.scheduledAt));
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([week, count]) => ({ week, count }))
    .sort((a, b) => (a.week < b.week ? -1 : a.week > b.week ? 1 : 0));
};

// topCompanies: top 5 company names by application count.
const buildTopCompanies = (applications) => {
  const counts = new Map();
  for (const app of applications) {
    const name = app.companyName || 'Unknown';
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : 1))
    .slice(0, 5);
};

// responseRate per §5 definition.
const computeResponseRate = (applications) => {
  const numerator = countByStatuses(applications, RESPONDED_STATUSES);
  const denominator = countByStatuses(applications, RESPONSE_DENOMINATOR_STATUSES);
  return pct(numerator, denominator);
};

// avgTimeToInterviewDays: avg days between appliedDate and earliest interview
// scheduledAt, across applications that have both. 0 when none qualify.
const computeAvgTimeToInterviewDays = (applications, interviews) => {
  // Earliest interview per application.
  const earliestByApp = new Map();
  for (const interview of interviews) {
    if (!interview.scheduledAt) continue;
    const scheduled = new Date(interview.scheduledAt).getTime();
    const existing = earliestByApp.get(interview.applicationId);
    if (existing === undefined || scheduled < existing) {
      earliestByApp.set(interview.applicationId, scheduled);
    }
  }

  let total = 0;
  let n = 0;
  for (const app of applications) {
    if (!app.appliedDate) continue;
    const earliest = earliestByApp.get(app.id);
    if (earliest === undefined) continue;
    const applied = new Date(app.appliedDate).getTime();
    const diffDays = (earliest - applied) / 86400000;
    if (diffDays < 0) continue; // ignore interviews scheduled before applying
    total += diffDays;
    n += 1;
  }

  if (!n) return 0;
  return Math.round((total / n) * 10) / 10; // one decimal place
};

// ---------------------------------------------------------------------------
// Public service functions
// ---------------------------------------------------------------------------

// GET /analytics/dashboard
export const getDashboard = async (userId) => {
  const now = new Date();
  const { applications, interviews, notes } = await loadUserData(userId);

  const totalApplications = applications.length;

  const { start: weekStart, end: weekEnd } = currentIsoWeekRange(now);
  const appliedThisWeek = applications.filter((app) => {
    if (!app.appliedDate) return false;
    const d = new Date(app.appliedDate);
    return d >= weekStart && d < weekEnd;
  }).length;

  const interviewsScheduled = interviews.filter(
    (i) => i.result === 'PENDING' && new Date(i.scheduledAt) >= now
  ).length;

  const offersReceived = countByStatuses(applications, ['OFFER']);
  const rejections = countByStatuses(applications, ['REJECTED']);
  const responseRate = computeResponseRate(applications);

  // recentApplications: <=5 newest, include company name.
  const recentApplications = applications.slice(0, 5).map((app) => ({
    id: app.id,
    jobTitle: app.jobTitle,
    companyName: app.companyName,
    status: app.status,
    source: app.source,
    appliedDate: app.appliedDate,
    createdAt: app.createdAt,
  }));

  // upcomingInterviews: <=5 future PENDING-or-any interviews, ascending,
  // enriched with the parent application's jobTitle/companyName.
  const appById = new Map(applications.map((a) => [a.id, a]));
  const upcomingInterviews = interviews
    .filter((i) => new Date(i.scheduledAt) >= now)
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
    .slice(0, 5)
    .map((i) => {
      const parent = appById.get(i.applicationId);
      return {
        id: i.id,
        applicationId: i.applicationId,
        type: i.type,
        scheduledAt: i.scheduledAt,
        locationOrLink: i.locationOrLink,
        interviewerName: i.interviewerName,
        result: i.result,
        jobTitle: parent ? parent.jobTitle : null,
        companyName: parent ? parent.companyName : null,
      };
    });

  // pendingFollowUps: <=5 applications where nextFollowUpDate < now and status
  // not in OFFER/REJECTED/WITHDRAWN. Most overdue first.
  const closedStatuses = ['OFFER', 'REJECTED', 'WITHDRAWN'];
  const pendingFollowUps = applications
    .filter(
      (app) =>
        app.nextFollowUpDate &&
        new Date(app.nextFollowUpDate) < now &&
        !closedStatuses.includes(app.status)
    )
    .sort((a, b) => new Date(a.nextFollowUpDate) - new Date(b.nextFollowUpDate))
    .slice(0, 5)
    .map((app) => ({
      id: app.id,
      jobTitle: app.jobTitle,
      companyName: app.companyName,
      status: app.status,
      nextFollowUpDate: app.nextFollowUpDate,
    }));

  // recentNotes: <=5 newest notes.
  const recentNotes = notes.slice(0, 5).map((note) => ({
    id: note.id,
    title: note.title,
    content: note.content,
    applicationId: note.applicationId,
    companyId: note.companyId,
    createdAt: note.createdAt,
  }));

  return {
    totalApplications,
    appliedThisWeek,
    interviewsScheduled,
    offersReceived,
    rejections,
    responseRate,
    recentApplications,
    upcomingInterviews,
    pendingFollowUps,
    recentNotes,
  };
};

// GET /analytics/charts
export const getCharts = async (userId) => {
  const now = new Date();
  const [applications, interviews] = await Promise.all([
    prisma.application.findMany({ where: { userId } }),
    prisma.interview.findMany({ where: { userId } }),
  ]);

  return {
    applicationsByStatus: buildApplicationsByStatus(applications),
    applicationsBySource: buildApplicationsBySource(applications),
    applicationsOverTime: buildApplicationsOverTime(applications, now),
    interviewsPerWeek: buildInterviewsPerWeek(interviews),
  };
};

// GET /analytics/insights
export const getInsights = async (userId) => {
  const now = new Date();
  const [applications, interviews] = await Promise.all([
    prisma.application.findMany({ where: { userId } }),
    prisma.interview.findMany({ where: { userId } }),
  ]);

  const totalApplications = applications.length;
  const responseRate = computeResponseRate(applications);
  const interviewConversionRate = pct(
    countByStatuses(applications, ['INTERVIEW', 'TECHNICAL_TEST', 'OFFER']),
    totalApplications
  );
  const offerRate = pct(countByStatuses(applications, ['OFFER']), totalApplications);
  const rejectionRate = pct(
    countByStatuses(applications, ['REJECTED']),
    totalApplications
  );
  const avgTimeToInterviewDays = computeAvgTimeToInterviewDays(
    applications,
    interviews
  );

  return {
    responseRate,
    interviewConversionRate,
    offerRate,
    rejectionRate,
    avgTimeToInterviewDays,
    topCompanies: buildTopCompanies(applications),
    applicationsByStatus: buildApplicationsByStatus(applications),
    applicationsBySource: buildApplicationsBySource(applications),
    applicationsOverTime: buildApplicationsOverTime(applications, now),
  };
};
