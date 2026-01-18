import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { HTTP_STATUS } from '../constants';
import logger from '../utils/logger';
import env from '../config/env';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  logger.error('Error occurred', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  if (err instanceof ZodError) {
    res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      message: 'Validation error',
      errors: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  // Handle known errors
  if (err.message.includes('duplicate key')) {
    res.status(HTTP_STATUS.CONFLICT).json({
      success: false,
      message: 'Resource already exists',
    });
    return;
  }

  if (err.message.includes('not found')) {
    res.status(HTTP_STATUS.NOT_FOUND).json({
      success: false,
      message: err.message,
    });
    return;
  }

  // Default error
  res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
    success: false,
    message: env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
};
