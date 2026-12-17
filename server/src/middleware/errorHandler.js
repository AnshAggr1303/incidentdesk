import { AppError } from '../utils/AppError.js';

function toAppError(err) {
  if (err instanceof AppError) return err;
  if (err.type === 'entity.parse.failed') {
    return new AppError(400, 'VALIDATION_ERROR', 'Request body is not valid JSON');
  }
  if (err.code === 11000) {
    return new AppError(409, 'CONFLICT', 'Resource already exists');
  }
  return null;
}

// Express recognises error handlers by their four arguments, so `next` must stay.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const known = toAppError(err);
  if (!known) {
    // Log the real error server-side; the client only gets a generic message.
    process.stderr.write(`${err.stack ?? err}\n`);
  }
  const appError = known ?? new AppError(500, 'INTERNAL_ERROR', 'Something went wrong');
  res.status(appError.status).json({
    error: { code: appError.code, message: appError.message, details: appError.details },
  });
}
