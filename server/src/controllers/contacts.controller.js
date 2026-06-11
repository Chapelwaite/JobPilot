import prisma from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPagination } from '../utils/normalize.js';

// Throw a 404 when a contact does not exist for the current user.
const notFoundError = () => {
  const err = new Error('Contact not found');
  err.status = 404;
  return err;
};

// Throw a 400 when a referenced company/application is invalid or not owned.
const badRefError = (message) => {
  const err = new Error(message);
  err.status = 400;
  return err;
};

// Ensure any provided companyId / applicationId belongs to the current user.
// Returns nothing; throws a 400 error when a reference is invalid.
const assertReferencesOwned = async (userId, { companyId, applicationId }) => {
  if (companyId) {
    const company = await prisma.company.findFirst({
      where: { id: companyId, userId },
      select: { id: true },
    });
    if (!company) {
      throw badRefError('Company not found');
    }
  }

  if (applicationId) {
    const application = await prisma.application.findFirst({
      where: { id: applicationId, userId },
      select: { id: true },
    });
    if (!application) {
      throw badRefError('Application not found');
    }
  }
};

// Relations returned on every contact row.
const contactInclude = {
  company: { select: { id: true, name: true } },
  application: { select: { id: true, jobTitle: true, companyName: true } },
};

// GET /api/contacts — list the current user's contacts.
// Query: search (fullName/email, insensitive), companyId, applicationId.
export const listContacts = asyncHandler(async (req, res) => {
  const { search, companyId, applicationId } = req.query;

  const where = { userId: req.user.id };

  if (search) {
    where.OR = [
      { fullName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (companyId) {
    where.companyId = companyId;
  }

  if (applicationId) {
    where.applicationId = applicationId;
  }

  const data = await prisma.contact.findMany({
    where,
    include: contactInclude,
    orderBy: { createdAt: 'desc' },
  });

  res.json({
    data,
    pagination: buildPagination(1, data.length, data.length),
  });
});

// POST /api/contacts — create a contact for the current user.
export const createContact = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    phone,
    role,
    linkedinUrl,
    notes,
    companyId,
    applicationId,
  } = req.body;

  await assertReferencesOwned(req.user.id, { companyId, applicationId });

  const contact = await prisma.contact.create({
    data: {
      userId: req.user.id,
      fullName,
      email: email || null,
      phone: phone || null,
      role: role || null,
      linkedinUrl: linkedinUrl || null,
      notes: notes || null,
      companyId: companyId || null,
      applicationId: applicationId || null,
    },
    include: contactInclude,
  });

  res.status(201).json(contact);
});

// PUT /api/contacts/:id — update a contact the current user owns.
export const updateContact = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await prisma.contact.findFirst({
    where: { id, userId: req.user.id },
    select: { id: true },
  });

  if (!existing) {
    throw notFoundError();
  }

  const {
    fullName,
    email,
    phone,
    role,
    linkedinUrl,
    notes,
    companyId,
    applicationId,
  } = req.body;

  await assertReferencesOwned(req.user.id, { companyId, applicationId });

  const contact = await prisma.contact.update({
    where: { id },
    data: {
      fullName,
      email: email || null,
      phone: phone || null,
      role: role || null,
      linkedinUrl: linkedinUrl || null,
      notes: notes || null,
      companyId: companyId || null,
      applicationId: applicationId || null,
    },
    include: contactInclude,
  });

  res.json(contact);
});

// DELETE /api/contacts/:id — delete a contact the current user owns.
export const deleteContact = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await prisma.contact.findFirst({
    where: { id, userId: req.user.id },
    select: { id: true },
  });

  if (!existing) {
    throw notFoundError();
  }

  await prisma.contact.delete({ where: { id } });

  res.json({ message: 'Deleted' });
});
