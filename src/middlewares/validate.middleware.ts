import type { Request, Response, NextFunction } from 'express';
import type { ZodType } from '@/lib/zod';

export const validate = (schema: ZodType) => (req: Request, _res: Response, next: NextFunction): void => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    next(result.error);
    return;
  }
  req.body = result.data;
  next();
};
