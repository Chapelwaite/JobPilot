import { z } from 'zod';

import prisma from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toDate, toInt, buildPagination } from '../utils/normalize.js';
import { recordTimeline } from '../services/timeline.service.js';

const INTERVIEW_TYPES = [
  'HR_SCREEN',
  'TECHNICAL',
  'FINAL',
  'CULTURE_FIT',
  'OTHER',
];
const INTERVIEW_RESULTS = ['PENDING', 'PASSED', 'FAILED', 'CANCELLED'];

// Create an Error carrying an HTTP status so the central error handler maps it.
const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

// Validation schema for create/update interview bodies.
export const interviewSchema = z.object({
  applicationId: z
    .string({ required_error: 'applicationId is required' })
    .min(1, 'applicationId is required'),
  scheduledAt: z
    .string({ required_error: 'scheduledAt is required' })
    .min(1, 'scheduledAt is required')
    .refine((v) => !Number.isNaN(new Date(v).getTime()), {
      message: 'scheduledAt must be a valid date',
    }),
  type: z.enum(INTERVIEW_TYPES).optional(),
  result: z.enum(INTERVIEW_RESULTS).optional(),
  durationMinutes: z
    .union([z.number(), z.string()])
    .nullish()
    .transform((v) => toInt(v)),
  locationOrLink: z.string().trim().max(500).nullish(),
  interviewerName: z.string().trim().max(200).nullish(),
  notes: z.string().trim().max(5000).nullish(),
});

// Schema for the PATCH /:id/result endpoint.
export const interviewResultSchema = z.object({
  result: z.enum(INTERVIEW_RESULTS, {
    required_error: 'result is required',
    invalid_type_error: 'result is invalid',
  }),
});

const applicationSelect = {
  select: { id: true, jobTitle: true, companyName: true },
};

// Ensure an application exists and belongs to the current user.
const assertApplicationOwned = async (applicationId, userId) => {
  const application = await prisma.application.findFirst({
    where: { id: applicationId, userId },
    select: { id: true },
  });
  if (!application) {
    throw httpError(404, 'Application not found');
  }
  return application;
};

// GET /api/interviews
// Query: applicationId, result, type, startDate, endDate (filter on scheduledAt).
export const listInterviews = asyncHandler(async (req, res) => {
  const { applicationId, result, type, startDate, endDate } = req.query;

  const where = { userId: req.user.id };

  if (applicationId) where.applicationId = applicationId;

  if (result && INTERVIEW_RESULTS.includes(result)) where.result = result;

  if (type && INTERVIEW_TYPES.includes(type)) where.type = type;

  const from = toDate(startDate);
  const to = toDate(endDate);
  if (from || to) {
    where.scheduledAt = {};
    if (from) where.scheduledAt.gte = from;
    if (to) where.scheduledAt.lte = to;
  }

  const interviews = await prisma.interview.findMany({
    where,
    include: { application: applicationSelect },
    orderBy: { scheduledAt: 'desc' },
  });

  res.json({
    data: interviews,
    pagination: buildPagination(1, interviews.length, interviews.length),
  });
});

// POST /api/interviews
export const createInterview = asyncHandler(async (req, res) => {
  const {
    applicationId,
    scheduledAt,
    type,
    result,
    durationMinutes,
    locationOrLink,
    interviewerName,
    notes,
  } = req.body;

  await assertApplicationOwned(applicationId, req.user.id);

  const scheduled = toDate(scheduledAt);
  if (!scheduled) {
    throw httpError(400, 'scheduledAt must be a valid date');
  }

  const interview = await prisma.interview.create({
    data: {
      userId: req.user.id,
      applicationId,
      scheduledAt: scheduled,
      type: type || undefined,
      result: result || undefined,
      durationMinutes: durationMinutes ?? null,
      locationOrLink: locationOrLink ?? null,
      interviewerName: interviewerName ?? null,
      notes: notes ?? null,
    },
    include: { application: applicationSelect },
  });

  await recordTimeline({
    userId: req.user.id,
    applicationId,
    type: 'INTERVIEW_SCHEDULED',
    message: `${interview.type} interview scheduled`,
  });

  res.status(201).json(interview);
});

// PUT /api/interviews/:id
export const updateInterview = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await prisma.interview.findFirst({
    where: { id, userId: req.user.id },
    select: { id: true },
  });
  if (!existing) {
    throw httpError(404, 'Interview not found');
  }

  const {
    applicationId,
    scheduledAt,
    type,
    result,
    durationMinutes,
    locationOrLink,
    interviewerName,
    notes,
  } = req.body;

  // If the application is being changed, it must also belong to the user.
  if (applicationId) {
    await assertApplicationOwned(applicationId, req.user.id);
  }

  const scheduled = toDate(scheduledAt);
  if (!scheduled) {
    throw httpError(400, 'scheduledAt must be a valid date');
  }

  const interview = await prisma.interview.update({
    where: { id },
    data: {
      applicationId: applicationId || undefined,
      scheduledAt: scheduled,
      type: type || undefined,
      result: result || undefined,
      durationMinutes: durationMinutes ?? null,
      locationOrLink: locationOrLink ?? null,
      interviewerName: interviewerName ?? null,
      notes: notes ?? null,
    },
    include: { application: applicationSelect },
  });

  res.json(interview);
});

// DELETE /api/interviews/:id
export const deleteInterview = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await prisma.interview.findFirst({
    where: { id, userId: req.user.id },
    select: { id: true },
  });
  if (!existing) {
    throw httpError(404, 'Interview not found');
  }

  await prisma.interview.delete({ where: { id } });

  res.json({ message: 'Deleted' });
});

// PATCH /api/interviews/:id/result
export const updateInterviewResult = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { result } = req.body;

  const existing = await prisma.interview.findFirst({
    where: { id, userId: req.user.id },
    select: { id: true, applicationId: true },
  });
  if (!existing) {
    throw httpError(404, 'Interview not found');
  }

  const interview = await prisma.interview.update({
    where: { id },
    data: { result },
    include: { application: applicationSelect },
  });

  await recordTimeline({
    userId: req.user.id,
    applicationId: existing.applicationId,
    type: 'INTERVIEW_RESULT',
    message: `Interview result: ${result}`,
  });

  res.json(interview);
});
