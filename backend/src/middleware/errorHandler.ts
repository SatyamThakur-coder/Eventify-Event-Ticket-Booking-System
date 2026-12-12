import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError, errorResponse } from '../utils/errors.js';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json(errorResponse(err.message, err.errorCode));
    return;
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    const message = firstIssue ? `${firstIssue.path.join('.') || 'input'}: ${firstIssue.message}` : 'Invalid request input';
    res.status(400).json(errorResponse(message, 'VALIDATION_ERROR'));
    return;
  }

  res.status(500).json(errorResponse('Internal server error', 'INTERNAL_SERVER_ERROR'));
}
