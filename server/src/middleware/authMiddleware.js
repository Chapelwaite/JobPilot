import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import prisma from '../config/prisma.js';
import { sanitizeUser } from '../utils/normalize.js';

// Verifies the Bearer token, loads the user, and attaches the sanitized user to req.user.
const requireAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      return res
        .status(401)
        .json({ message: 'Authentication required', errors: [] });
    }

    const payload = jwt.verify(token, env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        targetRole: true,
        targetLocation: true,
        preferredRemoteType: true,
        defaultCurrency: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return res
        .status(401)
        .json({ message: 'Authentication required', errors: [] });
    }

    req.user = sanitizeUser(user);
    return next();
  } catch {
    return res
      .status(401)
      .json({ message: 'Invalid or expired token', errors: [] });
  }
};

export default requireAuth;
