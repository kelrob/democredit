import type { Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import type { ApiResponse } from '@/types/common.types';

export const sendSuccess = <T>(res: Response, message: string, data?: T, statusCode = StatusCodes.OK): Response => {
  const body: ApiResponse<T> = { success: true, message, ...(data !== undefined && { data }) };
  return res.status(statusCode).json(body);
};

export const sendError = (
  res: Response,
  message: string,
  statusCode = StatusCodes.BAD_REQUEST,
  errors?: Record<string, string>,
): Response => {
  const body: ApiResponse = { success: false, message, ...(errors && { errors }) };
  return res.status(statusCode).json(body);
};
