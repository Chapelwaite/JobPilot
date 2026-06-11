import { z } from 'zod';

import prisma from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPagination, toInt } from '../utils/normalize.js';
import { recordTimeline } from '../services/timeline.service.js';

// Validation schema for create/update of a task.
export const taskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional().nullable(),
  dueDate: z.coerce.date().optional().nullable(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  isCompleted: z.boolean().optional(),
  applicationId: z.string().optional().nullable(),
});

const APPLICATION_SELECT = {
  select: { id: true, jobTitle: true, companyName: true },
};

// Ensure the given application belongs to the current user. Returns the
// application id when valid, throws a 404 when the application is not found.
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

// GET /api/tasks
// Filters: completed ("true"/"false"), priority, overdue ("true"), applicationId.
export const listTasks = asyncHandler(async (req, res) => {
  const { completed, priority, overdue, applicationId } = req.query;

  const where = { userId: req.user.id };

  if (completed === 'true') where.isCompleted = true;
  else if (completed === 'false') where.isCompleted = false;

  if (priority) where.priority = priority;

  if (applicationId) where.applicationId = applicationId;

  if (overdue === 'true') {
    where.isCompleted = false;
    where.dueDate = { lt: new Date() };
  }

  const page = Math.max(toInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(toInt(req.query.limit) || 100, 1), 200);
  const skip = (page - 1) * limit;

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      include: { application: APPLICATION_SELECT },
      // Incomplete tasks first, then by due date (soonest first, nulls last),
      // finally newest created.
      orderBy: [
        { isCompleted: 'asc' },
        { dueDate: 'asc' },
        { createdAt: 'desc' },
      ],
      skip,
      take: limit,
    }),
    prisma.task.count({ where }),
  ]);

  res.json({ data: tasks, pagination: buildPagination(page, limit, total) });
});

// POST /api/tasks
export const createTask = asyncHandler(async (req, res) => {
  const { title, description, dueDate, priority, isCompleted, applicationId } =
    req.body;

  const ownedApplicationId = await assertApplicationOwnership(
    applicationId,
    req.user.id
  );

  const task = await prisma.task.create({
    data: {
      userId: req.user.id,
      title,
      description: description ?? null,
      dueDate: dueDate ?? null,
      priority: priority ?? 'MEDIUM',
      isCompleted: isCompleted ?? false,
      applicationId: ownedApplicationId,
    },
    include: { application: APPLICATION_SELECT },
  });

  if (ownedApplicationId) {
    await recordTimeline({
      userId: req.user.id,
      applicationId: ownedApplicationId,
      type: 'TASK_CREATED',
      message: `Task created: ${task.title}`,
      metadata: { taskId: task.id },
    });
  }

  res.status(201).json(task);
});

// PUT /api/tasks/:id
export const updateTask = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, description, dueDate, priority, isCompleted, applicationId } =
    req.body;

  const existing = await prisma.task.findFirst({
    where: { id, userId: req.user.id },
    select: { id: true },
  });
  if (!existing) {
    return res.status(404).json({ message: 'Task not found', errors: [] });
  }

  const ownedApplicationId = await assertApplicationOwnership(
    applicationId,
    req.user.id
  );

  const task = await prisma.task.update({
    where: { id },
    data: {
      title,
      description: description ?? null,
      dueDate: dueDate ?? null,
      priority: priority ?? 'MEDIUM',
      isCompleted: isCompleted ?? false,
      applicationId: applicationId === undefined ? undefined : ownedApplicationId,
    },
    include: { application: APPLICATION_SELECT },
  });

  res.json(task);
});

// DELETE /api/tasks/:id
export const deleteTask = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await prisma.task.findFirst({
    where: { id, userId: req.user.id },
    select: { id: true },
  });
  if (!existing) {
    return res.status(404).json({ message: 'Task not found', errors: [] });
  }

  await prisma.task.delete({ where: { id } });

  res.json({ message: 'Deleted' });
});

// PATCH /api/tasks/:id/complete
// Body: { isCompleted } optional. When omitted, toggles the current value
// (defaulting to marking complete).
export const completeTask = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await prisma.task.findFirst({
    where: { id, userId: req.user.id },
    select: { id: true, isCompleted: true, title: true, applicationId: true },
  });
  if (!existing) {
    return res.status(404).json({ message: 'Task not found', errors: [] });
  }

  const next =
    typeof req.body?.isCompleted === 'boolean'
      ? req.body.isCompleted
      : !existing.isCompleted;

  const task = await prisma.task.update({
    where: { id },
    data: { isCompleted: next },
    include: { application: APPLICATION_SELECT },
  });

  const becameComplete = next && !existing.isCompleted;
  if (becameComplete && existing.applicationId) {
    await recordTimeline({
      userId: req.user.id,
      applicationId: existing.applicationId,
      type: 'TASK_COMPLETED',
      message: `Task completed: ${existing.title}`,
      metadata: { taskId: existing.id },
    });
  }

  res.json(task);
});
