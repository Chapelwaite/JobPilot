import { PrismaClient } from '@prisma/client';

// Guard against creating multiple PrismaClient instances during dev hot-reload.
const globalForPrisma = globalThis;

const prisma = globalForPrisma.__jobpilotPrisma ?? new PrismaClient();

if (!globalForPrisma.__jobpilotPrisma) {
  globalForPrisma.__jobpilotPrisma = prisma;
}

export default prisma;
