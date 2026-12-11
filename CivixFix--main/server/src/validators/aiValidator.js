import { z } from 'zod';

export const reviewAISchema = z.object({
  category: z.enum(['road', 'streetlight', 'garbage', 'water', 'drainage', 'electricity', 'public_safety', 'other', 'POTHOLE', 'GARBAGE', 'STREETLIGHT', 'WATER_LEAKAGE', 'DRAINAGE', 'OTHER']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical', 'LOW', 'MEDIUM', 'HIGH', 'URGENT', 'CRITICAL']).optional(),
  severity: z.enum(['low', 'moderate', 'high', 'critical', 'LOW', 'MODERATE', 'HIGH', 'CRITICAL']).optional(),
  departmentId: z.string().nullable().optional(),
  applyToComplaint: z.boolean().optional().default(true),
  remarks: z.string().optional()
});
