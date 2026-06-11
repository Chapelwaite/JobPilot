import prisma from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { hashPassword, comparePassword } from '../utils/hash.js';
import { sanitizeUser } from '../utils/normalize.js';

// PUT /api/user/profile — update the current user's profile fields.
export const updateProfile = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    targetRole,
    targetLocation,
    preferredRemoteType,
    defaultCurrency,
  } = req.body;

  const updated = await prisma.user.update({
    where: { id: req.user.id },
    data: {
      fullName,
      email,
      targetRole,
      targetLocation,
      preferredRemoteType,
      defaultCurrency,
    },
  });

  res.json(sanitizeUser(updated));
});

// PUT /api/user/password — change the current user's password.
export const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
  });

  const valid = await comparePassword(currentPassword, user.passwordHash);
  if (!valid) {
    const err = new Error('Current password is incorrect');
    err.status = 400;
    throw err;
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: req.user.id },
    data: { passwordHash },
  });

  res.json({ message: 'Password updated' });
});
