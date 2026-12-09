export function errorHandler(err, req, res, next) {
  const statusCode = Number.isInteger(err?.statusCode) ? err.statusCode : 500;

  const payload = {
    error: {
      code: err?.code || 'INTERNAL_ERROR',
      message: err?.publicMessage || err?.message || 'Something went wrong',
      status: statusCode,
    },
  };

  // Server-side logging with full context
  // eslint-disable-next-line no-console
  console.error(
    `[${req.method} ${req.originalUrl}]`,
    `status=${statusCode}`,
    `code=${payload.error.code}`,
    err?.stack || err
  );

  if (process.env.NODE_ENV !== 'production' && err?.details) {
    payload.error.details = err.details;
  }

  res.status(statusCode).json(payload);
}


