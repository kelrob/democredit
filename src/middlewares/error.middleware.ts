import type { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ZodError } from '@/lib/zod';
import { AppError } from '@/utils/errors';
import { sendError } from '@/utils/response';

export const errorMiddleware = (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
  if (err instanceof ZodError) {
    const errors = err.issues.reduce<Record<string, string>>((acc, issue) => {
      const field = issue.path.join('.') || 'general';
      acc[field] = issue.message;
      return acc;
    }, {});
    sendError(res, 'Validation failed', StatusCodes.BAD_REQUEST, errors);
    return;
  }

  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode);
    return;
  }

  console.error(err);
  sendError(res, 'An unexpected error occurred', StatusCodes.INTERNAL_SERVER_ERROR);
};
