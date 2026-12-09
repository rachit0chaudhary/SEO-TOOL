export function createError({ code, status, message, publicMessage, details }) {
  const err = new Error(message || publicMessage || 'Unexpected error');
  err.code = code || 'INTERNAL_ERROR';
  err.statusCode = status || 500;
  err.publicMessage = publicMessage || message || 'Something went wrong';
  if (details) err.details = details;
  return err;
}

