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

export const companySchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  website: urlOrEmpty,
  industry: optionalString,
  location: optionalString,
  size: optionalString,
  notes: optionalString,
});

// Build the persisted payload, normalizing empty strings to null for optionals.
const toCompanyData = (body) => ({
  name: body.name,
  website: body.website ? body.website : null,
  industry: body.industry ? body.industry : null,
  location: body.location ? body.location : null,
  size: body.size ? body.size : null,
  notes: body.notes ? body.notes : null,
});

// Throw a 404 in the locked error format when a company isn't owned by the user.
const notFoundError = () => {
  const err = new Error('Company not found');
  err.status = 404;
  return err;
};

// GET /api/companies — list the user's companies, optional name search.
export const listCompanies = asyncHandler(async (req, res) => {
  const { search } = req.query;

  const where = { userId: req.user.id };
  if (search && String(search).trim()) {
    where.name = { contains: String(search).trim(), mode: 'insensitive' };
  }

  const data = await prisma.company.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { applications: true } },
    },
  });

  res.json({
    data,
    pagination: buildPagination(1, data.length, data.length),
  });
});

// POST /api/companies — create a company for the user.
export const createCompany = asyncHandler(async (req, res) => {
  const company = await prisma.company.create({
    data: {
      ...toCompanyData(req.body),
      userId: req.user.id,
    },
  });

  res.status(201).json(company);
});

// GET /api/companies/:id — single company with its applications.
export const getCompany = asyncHandler(async (req, res) => {
  const company = await prisma.company.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    include: {
      applications: {
        select: { id: true, jobTitle: true, status: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      },
      _count: { select: { applications: true } },
    },
  });

  if (!company) throw notFoundError();

  res.json(company);
});

// PUT /api/companies/:id — update an owned company.
export const updateCompany = asyncHandler(async (req, res) => {
  const existing = await prisma.company.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    select: { id: true },
  });

  if (!existing) throw notFoundError();

  const company = await prisma.company.update({
    where: { id: existing.id },
    data: toCompanyData(req.body),
  });

  res.json(company);
});

// DELETE /api/companies/:id — delete an owned company.
export const deleteCompany = asyncHandler(async (req, res) => {
  const existing = await prisma.company.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    select: { id: true },
  });

  if (!existing) throw notFoundError();

  await prisma.company.delete({ where: { id: existing.id } });

  res.json({ message: 'Deleted' });
});
