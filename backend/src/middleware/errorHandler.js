import { env } from '../config/env.js';

export function notFoundHandler(_req, res) {
  return res.status(404).json({
    error: 'ENDPOINT_NOT_FOUND',
    message: 'The requested API endpoint does not exist.',
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.message === 'CORS_ORIGIN_NOT_ALLOWED') {
    return res.status(403).json({
      error: 'CORS_FORBIDDEN',
      message: 'Origin is not permitted by platform CORS policy.',
    });
  }

  // Prisma known request errors
  if (err?.code === 'P2002') {
    return res.status(409).json({
      error: 'CONFLICT',
      message: 'A record with this unique value already exists.',
    });
  }

  if (err?.code === 'P2025') {
    return res.status(404).json({
      error: 'NOT_FOUND',
      message: 'Requested record was not found.',
    });
  }

  const statusCode = err?.statusCode || 500;
  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[API Error]', err);
  }

  return res.status(statusCode).json({
    error: err?.code || (statusCode === 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR'),
    message:
      statusCode === 500 && env.isProd
        ? 'An unexpected internal error occurred.'
        : err?.message || 'Request failed.',
  });
}
