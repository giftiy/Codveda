import { UniqueConstraintError, ValidationError } from 'sequelize';
import { ZodError } from 'zod';
import { HttpError } from '../http-error.js';

export function notFound(req) {
  throw new HttpError(404, `Cannot ${req.method} ${req.path}`);
}

function toHttpError(error) {
  if (error instanceof ZodError) {
    const details = Object.fromEntries(error.issues.map((issue) => [issue.path.join('.') || 'body', issue.message]));
    return new HttpError(400, 'Validation failed', details);
  }
  if (error instanceof UniqueConstraintError) return new HttpError(409, 'This record already exists');
  if (error instanceof ValidationError) {
    return new HttpError(400, 'Validation failed', Object.fromEntries(error.errors.map((e) => [e.path, e.message])));
  }
  return error;
}

// Express recognises an error handler by its four parameters.
export function errorHandler(original, req, res, next) {
  if (res.headersSent) return next(original);

  const error = toHttpError(original);
  const status = error.status ?? 500;
  if (status >= 500) console.error(original);

  res.status(status).json({
    error: {
      message: status >= 500 ? 'Internal server error' : error.message,
      ...(error.details && { details: error.details }),
    },
  });
}
