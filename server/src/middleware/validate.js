import { AppError } from '../utils/AppError.js';

// Express 5 makes req.query read-only, so parsed values go on req.validated.
export function validate(schemas) {
  return (req, res, next) => {
    const details = [];
    req.validated = {};
    for (const part of ['body', 'params', 'query']) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part]);
      if (result.success) {
        req.validated[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          details.push({ in: part, field: issue.path.join('.'), message: issue.message });
        }
      }
    }
    if (details.length > 0) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Request validation failed', details);
    }
    next();
  };
}
