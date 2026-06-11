import { z } from 'zod';

import prisma from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPagination, toInt } from '../utils/normalize.js';
import { recordTimeline } from '../services/timeline.service.js';

// Validation schema for create/update of a note.
export const noteSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  content: z.string().min(1, 'Content is required'),
  tags: z.array(z.string()).optional().nullable(),
  applicationId: z.string().optional().nullable(),
  companyId: z.string().optional().nullable(),
});

const INCLUDE_RELATIONS = {
  application: { select: { id: true, jobTitle: true } },
  company: { select: { id: true, name: true } },
};

// Ensure the given application belongs to the current user.
const assertApplicationOwnership = async (applicationId, userId) => {
  if (!applicationId) return null;
  const application = await prisma.application.findFirst({
    where: { id: applicationId, userId },
    select: { id: true },
  });
  if (!application) {
    const err = new Error('Application not found');
    err.status = 404;
    throw err;
  }
  return application.id;
};

// Ensure the given company belongs to the current user.
const assertCompanyOwnership = async (companyId, userId) => {
  if (!companyId) return null;
  const company = await prisma.company.findFirst({
    where: { id: companyId, userId },
    select: { id: true },
  });
  if (!company) {
    const err = new Error('Company not found');
    err.status = 404;
    throw err;
  }
  return company.id;
};

// GET /api/notes
// Filters: search (title/content insensitive), applicationId, companyId.
export const listNotes = asyncHandler(async (req, res) => {
  const { search, applicationId, companyId } = req.query;

  const where = { userId: req.user.id };

  if (applicationId) where.applicationId = applicationId;
  if (companyId) where.companyId = companyId;

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { content: { contains: search, mode: 'insensitive' } },
    ];
  }

  const page = Math.max(toInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(toInt(req.query.limit) || 100, 1), 200);
  const skip = (page - 1) * limit;

  const [notes, total] = await Promise.all([
    prisma.note.findMany({
      where,
      include: INCLUDE_RELATIONS,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.note.count({ where }),
  ]);

  res.json({ data: notes, pagination: buildPagination(page, limit, total) });
});

// POST /api/notes
export const createNote = asyncHandler(async (req, res) => {
  const { title, content, tags, applicationId, companyId } = req.body;

  const ownedApplicationId = await assertApplicationOwnership(
    applicationId,
    req.user.id
  );
  const ownedCompanyId = await assertCompanyOwnership(companyId, req.user.id);

  const note = await prisma.note.create({
    data: {
      userId: req.user.id,
      title,
      content,
      tags: tags ?? undefined,
      applicationId: ownedApplicationId,
      companyId: ownedCompanyId,
    },
    include: INCLUDE_RELATIONS,
  });

  if (ownedApplicationId) {
    await recordTimeline({
      userId: req.user.id,
      applicationId: ownedApplicationId,
      type: 'NOTE_ADDED',
      message: `Note added: ${note.title}`,
      metadata: { noteId: note.id },
    });
  }

  res.status(201).json(note);
});

// PUT /api/notes/:id
export const updateNote = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, content, tags, applicationId, companyId } = req.body;

  const existing = await prisma.note.findFirst({
    where: { id, userId: req.user.id },
    select: { id: true },
  });
  if (!existing) {
    return res.status(404).json({ message: 'Note not found', errors: [] });
  }

  const ownedApplicationId = await assertApplicationOwnership(
    applicationId,
    req.user.id
  );
  const ownedCompanyId = await assertCompanyOwnership(companyId, req.user.id);

  const note = await prisma.note.update({
    where: { id },
    data: {
      title,
      content,
      tags: tags ?? undefined,
      applicationId:
        applicationId === undefined ? undefined : ownedApplicationId,
      companyId: companyId === undefined ? undefined : ownedCompanyId,
    },
    include: INCLUDE_RELATIONS,
  });

  res.json(note);
});

// DELETE /api/notes/:id
export const deleteNote = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await prisma.note.findFirst({
    where: { id, userId: req.user.id },
    select: { id: true },
  });
  if (!existing) {
    return res.status(404).json({ message: 'Note not found', errors: [] });
  }

  await prisma.note.delete({ where: { id } });

  res.json({ message: 'Deleted' });
});
