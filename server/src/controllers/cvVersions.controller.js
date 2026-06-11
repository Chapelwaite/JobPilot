import { z } from 'zod';
import prisma from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPagination } from '../utils/normalize.js';

// Accepts a valid URL or an empty string (optional).
const urlOrEmpty = z
  .string()
  .trim()
  .url('Must be a valid URL')
  .or(z.literal(''))
  .optional();

const optionalString = z.string().trim().optional();

export const cvSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  versionLabel: z.string().trim().min(1, 'Version label is required'),
  targetRole: optionalString,
  fileUrl: urlOrEmpty,
  notes: optionalString,
  isDefault: z.boolean().optional(),
});

// Build the persisted payload, normalizing empty strings to null for optionals.
const toCvData = (body) => ({
  name: body.name,
  versionLabel: body.versionLabel,
  targetRole: body.targetRole ? body.targetRole : null,
  fileUrl: body.fileUrl ? body.fileUrl : null,
  notes: body.notes ? body.notes : null,
  isDefault: body.isDefault === true,
});

// Throw a 404 in the locked error format when a CV version isn't owned by the user.
const notFoundError = () => {
  const err = new Error('CV version not found');
  err.status = 404;
  return err;
};

// GET /api/cv-versions — list the user's CV versions.
export const listCVVersions = asyncHandler(async (req, res) => {
  const data = await prisma.cVVersion.findMany({
    where: { userId: req.user.id },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    include: {
      _count: { select: { applications: true } },
    },
  });

  res.json({
    data,
    pagination: buildPagination(1, data.length, data.length),
  });
});

// POST /api/cv-versions — create a CV version; unset other defaults if this is default.
export const createCVVersion = asyncHandler(async (req, res) => {
  const data = { ...toCvData(req.body), userId: req.user.id };

  let cvVersion;
  if (data.isDefault) {
    cvVersion = await prisma.$transaction(async (tx) => {
      await tx.cVVersion.updateMany({
        where: { userId: req.user.id, isDefault: true },
        data: { isDefault: false },
      });
      return tx.cVVersion.create({ data });
    });
  } else {
    cvVersion = await prisma.cVVersion.create({ data });
  }

  res.status(201).json(cvVersion);
});

// PUT /api/cv-versions/:id — update; unset others if isDefault becomes true.
export const updateCVVersion = asyncHandler(async (req, res) => {
  const existing = await prisma.cVVersion.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    select: { id: true },
  });

  if (!existing) throw notFoundError();

  const data = toCvData(req.body);

  let cvVersion;
  if (data.isDefault) {
    cvVersion = await prisma.$transaction(async (tx) => {
      await tx.cVVersion.updateMany({
        where: { userId: req.user.id, isDefault: true, id: { not: existing.id } },
        data: { isDefault: false },
      });
      return tx.cVVersion.update({ where: { id: existing.id }, data });
    });
  } else {
    cvVersion = await prisma.cVVersion.update({
      where: { id: existing.id },
      data,
    });
  }

  res.json(cvVersion);
});

// DELETE /api/cv-versions/:id — delete an owned CV version.
export const deleteCVVersion = asyncHandler(async (req, res) => {
  const existing = await prisma.cVVersion.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    select: { id: true },
  });

  if (!existing) throw notFoundError();

  await prisma.cVVersion.delete({ where: { id: existing.id } });

  res.json({ message: 'Deleted' });
});

// PATCH /api/cv-versions/:id/default — make this CV the default, unset all others.
export const setDefaultCVVersion = asyncHandler(async (req, res) => {
  const existing = await prisma.cVVersion.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    select: { id: true },
  });

  if (!existing) throw notFoundError();

  const cvVersion = await prisma.$transaction(async (tx) => {
    await tx.cVVersion.updateMany({
      where: { userId: req.user.id, isDefault: true, id: { not: existing.id } },
      data: { isDefault: false },
    });
    return tx.cVVersion.update({
      where: { id: existing.id },
      data: { isDefault: true },
    });
  });

  res.json(cvVersion);
});
