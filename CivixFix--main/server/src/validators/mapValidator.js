import { z } from 'zod';

export const mapQuerySchema = z.object({
  category: z.string().optional(),
  priority: z.string().optional(),
  status: z.string().optional(),
  department: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  north: z.string().or(z.number()).optional().transform((v) => (v !== undefined ? parseFloat(v) : undefined)),
  south: z.string().or(z.number()).optional().transform((v) => (v !== undefined ? parseFloat(v) : undefined)),
  east: z.string().or(z.number()).optional().transform((v) => (v !== undefined ? parseFloat(v) : undefined)),
  west: z.string().or(z.number()).optional().transform((v) => (v !== undefined ? parseFloat(v) : undefined))
});

export const nearbyQuerySchema = z.object({
  latitude: z.string().or(z.number()).transform((v) => parseFloat(v)).refine((val) => !isNaN(val) && val >= -90 && val <= 90, {
    message: 'Latitude must be a valid number between -90 and 90'
  }),
  longitude: z.string().or(z.number()).transform((v) => parseFloat(v)).refine((val) => !isNaN(val) && val >= -180 && val <= 180, {
    message: 'Longitude must be a valid number between -180 and 180'
  }),
  radius: z.string().or(z.number()).optional().default(5000).transform((v) => parseFloat(v)).refine((val) => !isNaN(val) && val > 0 && val <= 50000, {
    message: 'Radius must be between 1 and 50000 meters'
  })
});
