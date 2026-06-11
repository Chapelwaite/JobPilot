import prisma from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toDate } from '../utils/normalize.js';
import {
  toCsv,
  applicationFields,
  interviewFields,
  taskFields,
} from '../services/csv.service.js';

// Format a Date (or date-ish value) as YYYY-MM-DD, or '' when empty/invalid.
const formatDate = (value) => {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

// Build a "min - max" salary string from optional numbers, or '' when neither
// bound is set. Falls back to a single value when only one bound exists.
const formatSalary = (min, max) => {
  if (min == null && max == null) return '';
  if (min != null && max != null) return `${min} - ${max}`;
  return String(min != null ? min : max);
};

// Send a CSV string as a downloadable attachment.
const sendCsv = (res, filename, csv) => {
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
};

// GET /api/reports/applications.csv
// Query: startDate, endDate (filter on appliedDate), status.
export const exportApplications = asyncHandler(async (req, res) => {
  const { startDate, endDate, status } = req.query;

  const where = { userId: req.user.id };

  if (status) {
    where.status = status;
  }

  const start = toDate(startDate);
  const end = toDate(endDate);
  if (start || end) {
    where.appliedDate = {};
    if (start) where.appliedDate.gte = start;
    if (end) where.appliedDate.lte = end;
  }

  const applications = await prisma.application.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      cvVersion: { select: { name: true } },
    },
  });

  const rows = applications.map((app) => ({
    jobTitle: app.jobTitle,
    company: app.companyName,
    status: app.status,
    source: app.source,
    location: app.location || '',
    remoteType: app.remoteType,
    salary: formatSalary(app.salaryMin, app.salaryMax),
    appliedDate: formatDate(app.appliedDate),
    followUpDate: formatDate(app.nextFollowUpDate),
    cvVersion: app.cvVersion ? app.cvVersion.name : '',
    notes: app.notes || '',
  }));

  const csv = toCsv(rows, applicationFields);
  sendCsv(res, 'applications.csv', csv);
});

// GET /api/reports/interviews.csv
export const exportInterviews = asyncHandler(async (req, res) => {
  const interviews = await prisma.interview.findMany({
    where: { userId: req.user.id },
    orderBy: { scheduledAt: 'desc' },
    include: {
      application: { select: { jobTitle: true, companyName: true } },
    },
  });

  const rows = interviews.map((interview) => ({
    application: interview.application
      ? `${interview.application.jobTitle} - ${interview.application.companyName}`
      : '',
    type: interview.type,
    scheduledAt: formatDate(interview.scheduledAt),
    duration: interview.durationMinutes != null ? interview.durationMinutes : '',
    locationOrLink: interview.locationOrLink || '',
    interviewer: interview.interviewerName || '',
    result: interview.result,
  }));

  const csv = toCsv(rows, interviewFields);
  sendCsv(res, 'interviews.csv', csv);
});

// GET /api/reports/tasks.csv
export const exportTasks = asyncHandler(async (req, res) => {
  const tasks = await prisma.task.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    include: {
      application: { select: { jobTitle: true, companyName: true } },
    },
  });

  const rows = tasks.map((task) => ({
    title: task.title,
    description: task.description || '',
    priority: task.priority,
    dueDate: formatDate(task.dueDate),
    completed: task.isCompleted ? 'Yes' : 'No',
    application: task.application
      ? `${task.application.jobTitle} - ${task.application.companyName}`
      : '',
  }));

  const csv = toCsv(rows, taskFields);
  sendCsv(res, 'tasks.csv', csv);
});
