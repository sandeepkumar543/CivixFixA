import { z } from 'zod';
import { ApiError } from '../utils/apiError.js';

export const analyticsQuerySchema = z
  .object({
    range: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    groupBy: z.enum(['day', 'week', 'month', 'daily', 'weekly', 'monthly']).optional().default('day'),
    category: z.string().optional(),
    priority: z.string().optional(),
    status: z.string().optional(),
    department: z.string().optional()
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        const start = new Date(data.startDate);
        const end = new Date(data.endDate);
        if (isNaN(start.getTime()) || isNaN(end.getTime())) return false;
        return start <= end;
      }
      return true;
    },
    {
      message: 'startDate must be less than or equal to endDate, and both must be valid dates'
    }
  );

export const validateAnalyticsQuery = (query) => {
  const result = analyticsQuerySchema.safeParse(query);
  if (!result.success) {
    const errorMsg = result.error.errors.map((e) => e.message).join(', ');
    throw new ApiError(400, errorMsg);
  }
  return result.data;
};
