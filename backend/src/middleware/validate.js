import { ValidationError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse({
    body: req.body,
    query: req.query,
    params: req.params,
  });

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.slice(1).join('.'),
      message: issue.message,
      received: issue.received,
    }));
    logger.warn(`Validation failed on ${req.method} ${req.path}: ${JSON.stringify(errors)}`);
    throw new ValidationError(errors);
  }

  req.body = result.data.body || req.body;
  req.query = result.data.query || req.query;
  req.params = result.data.params || req.params;
  next();
};
