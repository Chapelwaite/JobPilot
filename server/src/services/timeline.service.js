import prisma from '../config/prisma.js';

// Best-effort timeline recorder. Creates a TimelineEvent for an application.
// Any failure is swallowed so it can never break the calling request.
export const recordTimeline = async ({
  userId,
  applicationId,
  type,
  message,
  metadata,
}) => {
  try {
    if (!userId || !applicationId || !type || !message) return null;

    const event = await prisma.timelineEvent.create({
      data: {
        userId,
        applicationId,
        type,
        message,
        metadata: metadata ?? undefined,
      },
    });

    return event;
  } catch {
    return null;
  }
};
