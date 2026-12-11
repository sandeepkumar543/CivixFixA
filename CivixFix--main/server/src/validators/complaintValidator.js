import { z } from 'zod';

export const createComplaintSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200, 'Title cannot exceed 200 characters'),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  category: z.string().min(1, 'Category is required'),
  priority: z.string().optional(),
  image: z.any().optional(),
  location: z.preprocess(
    (val) => {
      if (typeof val === 'string') {
        try {
          return JSON.parse(val);
        } catch (e) {
          return val;
        }
      }
      return val;
    },
    z.object({
      latitude: z.number().or(z.string().transform(v => parseFloat(v))),
      longitude: z.number().or(z.string().transform(v => parseFloat(v))),
      address: z.string().min(1, 'Address is required')
    })
  ).optional()
});

export const updateComplaintSchema = z.object({
  category: z.string().optional(),
  priority: z.string().optional(),
  department: z.string().optional(),
  assignedTo: z.string().optional(),
  status: z.string().optional(),
  remarks: z.string().optional()
});

export const assignWorkerSchema = z.object({
  workerId: z.string().min(1, 'workerId is required'),
  departmentId: z.string().optional(),
  priority: z.string().optional(),
  remarks: z.string().optional()
});

export const updateStatusSchema = z.object({
  status: z.string().min(1, 'Status is required'),
  remarks: z.string().optional()
});

export const verifyComplaintSchema = z.object({
  satisfied: z.boolean().optional(),
  feedback: z.string().optional()
});

export const complaintQuerySchema = z.object({
  page: z.string().or(z.number()).optional().refine(val => {
    if (val === undefined || val === '') return true;
    const num = Number(val);
    return Number.isInteger(num) && num >= 1;
  }, { message: 'Page parameter must be an integer greater than or equal to 1' }),
  limit: z.string().or(z.number()).optional().refine(val => {
    if (val === undefined || val === '') return true;
    const num = Number(val);
    return Number.isInteger(num) && num >= 1 && num <= 100;
  }, { message: 'Limit parameter must be an integer between 1 and 100' }),
  search: z.string().max(100, 'Search query cannot exceed 100 characters').optional(),
  category: z.string().optional(),
  priority: z.string().optional(),
  status: z.string().optional(),
  department: z.string().optional(),
  workerId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional()
});
