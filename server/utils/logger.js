export function logInfo(scope, message, extra = {}) {
  // eslint-disable-next-line no-console
  console.log(JSON.stringify({ level: 'info', scope, message, ...extra }));
}

export function logError(scope, error, extra = {}) {
  // eslint-disable-next-line no-console
  console.error(
    JSON.stringify({
      level: 'error',
      scope,
      message: error?.message || 'Error',
      code: error?.code,
      statusCode: error?.statusCode,
      stack: error?.stack,
      ...extra,
    })
  );
}

