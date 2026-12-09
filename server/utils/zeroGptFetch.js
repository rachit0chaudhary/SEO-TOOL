import { createError } from './httpError.js';

function getTimeoutMs() {
  const n = Number(process.env.ZEROGPT_REQUEST_TIMEOUT_MS);
  if (Number.isFinite(n) && n > 0) return n;
  return 360_000;
}

function networkDetails(error) {
  const cause = error?.cause;
  return {
    name: error?.name,
    message: error?.message,
    causeCode: cause?.code,
    causeMessage: cause?.message,
    causeName: cause?.name,
  };
}

/**
 * fetch() to ZeroGPT with a hard timeout and structured errors.
 * Node often surfaces failures as TypeError: fetch failed with a richer `error.cause`.
 */
export async function zeroGptFetch(url, init = {}) {
  const timeoutMs = getTimeoutMs();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
    });
    return res;
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw createError({
        code: 'ZEROGPT_REQUEST_TIMEOUT',
        status: 504,
        message: `ZeroGPT request exceeded ${timeoutMs}ms`,
        publicMessage:
          'Humanisation took too long. Try again, or use a shorter article.',
        details: { timeoutMs, ...networkDetails(error) },
      });
    }

    const msg = String(error?.message || '');
    if (error instanceof TypeError && msg.includes('fetch failed')) {
      throw createError({
        code: 'ZEROGPT_NETWORK_ERROR',
        status: 502,
        message: `ZeroGPT network error: ${error?.cause?.code || error?.cause?.message || msg}`,
        publicMessage:
          'Could not reach the humanisation service. Check your connection and try again.',
        details: networkDetails(error),
      });
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
