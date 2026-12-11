import { z } from 'zod';

export const getNotificationsQuerySchema = z.object({
  page: z.string().optional().transform((val) => (val ? Math.max(1, parseInt(val, 10)) : 1)),
  limit: z.string().optional().transform((val) => (val ? Math.min(100, Math.max(1, parseInt(val, 10))) : 20)),
  unread: z.string().optional().transform((val) => val === 'true')
});

export const markNotificationReadSchema = z.object({
  id: z.string().min(1, 'Notification ID is required')
});
