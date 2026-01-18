export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const MEDICINE_FREQUENCY = {
  ONCE_DAILY: 'once_daily',
  TWICE_DAILY: 'twice_daily',
  CUSTOM: 'custom',
} as const;

export const DOSE_STATUS = {
  TAKEN: 'taken',
  MISSED: 'missed',
  PENDING: 'pending',
} as const;

export const DEFAULT_NOTIFICATION_TIMES = {
  ONCE_DAILY: ['09:00'],
  TWICE_DAILY: ['09:00', '21:00'],
} as const;
