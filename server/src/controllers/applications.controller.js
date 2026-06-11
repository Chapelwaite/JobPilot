import { z } from 'zod';

import prisma from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toDate, toInt, buildPagination } from '../utils/normalize.js';
import { recordTimeline } from '../services/timeline.service.js';

// ---------------------------------------------------------------------------
// Enums (kept in sync with the Prisma schema in CONTRACTS §2).
// ---------------------------------------------------------------------------
const REMOTE_TYPES = ['ONSITE', 'HYBRID', 'REMOTE'];
const EMPLOYMENT_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP'];
const APPLICATION_STATUSES = [
  'SAVED',
  'APPLIED',
  'SCREENING',
  'INTERVIEW',
  'TECHNICAL_TEST',
  'OFFER',
  'REJECTED',
  'WITHDRAWN',
];
const APPLICATION_SOURCES = [
  'LINKEDIN',
  'INDEED',
  'COMPANY_WEBSITE',
  'REFERRAL',
  'EMAIL',
  'OTHER',
];

// ---------------------------------------------------------------------------
// Reusable field schemas.
// ---------------------------------------------------------------------------
// Accepts a valid URL, an empty string, or undefined. Empty strings are
// normalized to undefined so they are simply omitted from the payload.
const optionalUrl = z
  .union([z.string().url(), z.literal(''), z.undefined()])
  .transform((v) => (v === '' ? undefined : v));

// Accepts a positive number (coerced from strings), null, or undefined.
const optionalPositiveInt = z
  .union([
    z.coerce.number().int().positive(),
    z.null(),
    z.literal(''),
    z.undefined(),
  ])
  .transform((v) => (v === '' ? null : v));

// Accepts an ISO date string, null, empty string, or undefined.
const optionalDate = z
  .union([z.string().min(1), z.null(), z.literal(''), z.undefined()])
  .transform((v) => (v === '' ? null : v));

const optionalString = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((v) => (v === null ? undefined : v));

// ---------------------------------------------------------------------------
// Application body schema (used for create + update).
// ---------------------------------------------------------------------------
export const applicationSchema = z.object({
  jobTitle: z.string().min(1, 'Job title is required'),
  companyName: z.string().min(1, 'Company name is required'),
  companyWebsite: optionalUrl,
  jobPostUrl: optionalUrl,
  location: optionalString,
  remoteType: z.enum(REMOTE_TYPES).optional(),
  employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
  status: z.enum(APPLICATION_STATUSES).optional(),
  source: z.enum(APPLICATION_SOURCES).optional(),
  salaryMin: optionalPositiveInt,
  salaryMax: optionalPositiveInt,
  currency: optionalString,
  appliedDate: optionalDate,
  nextFollowUpDate: optionalDate,
  companyId: optionalString,
  cvVersionId: optionalString,
  coverLetterUsed: optionalString,
  notes: optionalString,
});

// Status-only schema for PATCH /:id/status.
export const statusSchema = z.object({
  status: z.enum(APPLICATION_STATUSES),
});

// ---------------------------------------------------------------------------
// Helpers.
// ---------------------------------------------------------------------------
const listSelectInclude = {
  company: { select: { id: true, name: true } },
  cvVersion: { select: { id: true, name: true, versionLabel: true } },
};

const detailInclude = {
  company: true,
  cvVersion: true,
  interviews: { orderBy: { scheduledAt: 'desc' } },
  contacts: true,
  tasks: { orderBy: { createdAt: 'desc' } },
  appNotes: { orderBy: { createdAt: 'desc' } },
  timelineEvents: { orderBy: { createdAt: 'desc' } },
};

const notFoundError = () => {
  const err = new Error('Application not found');
  err.status = 404;
  return err;
};

// Build a Prisma data object from a validated body, converting dates & ints.
const buildApplicationData = (body) => {
  const data = {};
  const passthrough = [
    'jobTitle',
    'companyName',
    'companyWebsite',
    'jobPostUrl',
    'location',
    'remoteType',
    'employmentType',
    'status',
    'source',
    'currency',
    'companyId',
    'cvVersionId',
    'coverLetterUsed',
    'notes',
  ];

  for (const key of passthrough) {
    if (body[key] !== undefined) data[key] = body[key];
  }

  if (body.salaryMin !== undefined) data.salaryMin = toInt(body.salaryMin);
  if (body.salaryMax !== undefined) data.salaryMax = toInt(body.salaryMax);
  if (body.appliedDate !== undefined) data.appliedDate = toDate(body.appliedDate);
  if (body.nextFollowUpDate !== undefined) {
    data.nextFollowUpDate = toDate(body.nextFollowUpDate);
  }

  // Empty relation ids mean "no link" — store null instead of "" (which breaks FKs).
  if (data.companyId === '') data.companyId = null;
  if (data.cvVersionId === '') data.cvVersionId = null;

  return data;
};

// Ensure any linked company / CV version actually belongs to the user, so one
// user can never attach (or read back) another user's records via the relation.
const verifyOwnedRefs = async (userId, data) => {
  if (data.companyId) {
    const company = await prisma.company.findFirst({
      where: { id: data.companyId, userId },
      select: { id: true },
    });
    if (!company) {
      const err = new Error('Company not found');
      err.status = 400;
      throw err;
    }
  }

  if (data.cvVersionId) {
    const cv = await prisma.cVVersion.findFirst({
      where: { id: data.cvVersionId, userId },
      select: { id: true },
    });
    if (!cv) {
      const err = new Error('CV version not found');
      err.status = 400;
      throw err;
    }
  }
};

// ---------------------------------------------------------------------------
// GET /api/applications
// ---------------------------------------------------------------------------
export const listApplications = asyncHandler(async (req, res) => {
  const {
    search,
    status,
    source,
    remoteType,
    companyId,
    startDate,
    endDate,
    sort,
  } = req.query;

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.max(parseInt(req.query.limit, 10) || 20, 1);

  const where = { userId: req.user.id };

  if (search) {
    where.OR = [
      { jobTitle: { contains: search, mode: 'insensitive' } },
      { companyName: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (status) where.status = status;
  if (source) where.source = source;
  if (remoteType) where.remoteType = remoteType;
  if (companyId) where.companyId = companyId;

  const appliedFrom = toDate(startDate);
  const appliedTo = toDate(endDate);
  if (appliedFrom || appliedTo) {
    where.appliedDate = {};
    if (appliedFrom) where.appliedDate.gte = appliedFrom;
    if (appliedTo) where.appliedDate.lte = appliedTo;
  }

  const orderBy = { createdAt: sort === 'oldest' ? 'asc' : 'desc' };

  const [data, total] = await Promise.all([
    prisma.application.findMany({
      where,
      include: listSelectInclude,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.application.count({ where }),
  ]);

  res.json({ data, pagination: buildPagination(page, limit, total) });
});

// ---------------------------------------------------------------------------
// POST /api/applications
// ---------------------------------------------------------------------------
export const createApplication = asyncHandler(async (req, res) => {
  const data = buildApplicationData(req.body);
  await verifyOwnedRefs(req.user.id, data);

  const created = await prisma.application.create({
    data: { ...data, userId: req.user.id },
  });

  await recordTimeline({
    userId: req.user.id,
    applicationId: created.id,
    type: 'APPLICATION_CREATED',
    message: `Application created for ${created.jobTitle} at ${created.companyName}`,
  });

  res.status(201).json(created);
});

// ---------------------------------------------------------------------------
// GET /api/applications/:id
// ---------------------------------------------------------------------------
export const getApplication = asyncHandler(async (req, res) => {
  const application = await prisma.application.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    include: detailInclude,
  });

  if (!application) throw notFoundError();

  res.json(application);
});

// ---------------------------------------------------------------------------
// PUT /api/applications/:id
// ---------------------------------------------------------------------------
export const updateApplication = asyncHandler(async (req, res) => {
  const existing = await prisma.application.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });

  if (!existing) throw notFoundError();

  const data = buildApplicationData(req.body);
  await verifyOwnedRefs(req.user.id, data);

  const updated = await prisma.application.update({
    where: { id: existing.id },
    data,
  });

  if (data.status !== undefined && data.status !== existing.status) {
    await recordTimeline({
      userId: req.user.id,
      applicationId: updated.id,
      type: 'STATUS_CHANGED',
      message: `Status changed from ${existing.status} to ${updated.status}`,
    });
  }

  res.json(updated);
});

// ---------------------------------------------------------------------------
// DELETE /api/applications/:id
// ---------------------------------------------------------------------------
export const deleteApplication = asyncHandler(async (req, res) => {
  const existing = await prisma.application.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });

  if (!existing) throw notFoundError();

  await prisma.application.delete({ where: { id: existing.id } });

  res.json({ message: 'Deleted' });
});

// ---------------------------------------------------------------------------
// PATCH /api/applications/:id/status
// ---------------------------------------------------------------------------
export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const existing = await prisma.application.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });

  if (!existing) throw notFoundError();

  const { status } = req.body;

  const updated = await prisma.application.update({
    where: { id: existing.id },
    data: { status },
  });

  if (status !== existing.status) {
    await recordTimeline({
      userId: req.user.id,
      applicationId: updated.id,
      type: 'STATUS_CHANGED',
      message: `Status changed from ${existing.status} to ${updated.status}`,
    });
  }

  res.json(updated);
});
