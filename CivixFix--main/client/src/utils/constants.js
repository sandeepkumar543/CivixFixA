export className ROLES = {
  CITIZEN: 'CITIZEN',
  WORKER: 'WORKER',
  ADMIN: 'ADMIN'
};

export const CATEGORIES = [
  { value: 'POTHOLE', label: 'Pothole / Road Damage' },
  { value: 'GARBAGE', label: 'Garbage / Overflowing Waste' },
  { value: 'STREETLIGHT', label: 'Broken Streetlight / Electrical' },
  { value: 'WATER_LEAKAGE', label: 'Water Leakage / Pipe Burst' },
  { value: 'DRAINAGE', label: 'Drainage / Sewage Overflow' },
  { value: 'OTHER', label: 'Other Infrastructure Issue' }
];

export const STATUS_LIST = [
  'SUBMITTED',
  'IN_PROGRESS',
  'RESOLVED_PENDING_VERIFICATION',
  'CLOSED',
  'REJECTED'
];
