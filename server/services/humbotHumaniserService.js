import { createError } from '../utils/httpError.js';
import { logError, logInfo } from '../utils/logger.js';

const HUMBOT_API_BASE = 'https://humbot.ai/api/humbot/v1';

function getTimeoutMs() {
  const n = Number(process.env.HUMBOT_REQUEST_TIMEOUT_MS);
  if (Number.isFinite(n) && n > 0) return n;
  return 240_000;
}

function getPollIntervalMs() {
  const n = Number(process.env.HUMBOT_POLL_INTERVAL_MS);
  if (Number.isFinite(n) && n > 0) return n;
  return 1500;
}

function getMaxPolls() {
  const n = Number(process.env.HUMBOT_MAX_POLLS);
  if (Number.isFinite(n) && n > 0) return n;
  return 120;
}

async function fetchWithTimeout(url, init = {}) {
  const controller = new AbortController();
  const timeoutMs = getTimeoutMs();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw createError({
        code: 'HUMBOT_REQUEST_TIMEOUT',
        status: 504,
        message: `Humbot request exceeded ${timeoutMs}ms`,
        publicMessage: 'Humanize Pro took too long. Please try again.',
        details: { timeoutMs },
      });
    }
    if (error instanceof TypeError) {
      throw createError({
        code: 'HUMBOT_NETWORK_ERROR',
        status: 502,
        message: `Humbot network error: ${error?.cause?.code || error?.message || 'fetch failed'}`,
        publicMessage: 'Could not reach Humanize Pro. Please try again.',
        details: {
          name: error?.name,
          message: error?.message,
          causeCode: error?.cause?.code,
          causeMessage: error?.cause?.message,
        },
      });
    }
    throw error;
  } finally {
    clearTimeout(id);
  }
}

function normalizeModelType(modelType) {
  const t = String(modelType || 'Quick').toLowerCase();
  if (t === 'quick') return 'Quick';
  if (t === 'advanced') return 'Advanced';
  return 'Quick';
}

export async function humaniseProHumbot({ text, modelType = 'Quick' }) {
  const apiKey = process.env.HUMBOT_API_KEY;
  if (!apiKey) {
    throw createError({
      code: 'HUMBOT_AUTH_CONFIG_ERROR',
      status: 500,
      message: 'HUMBOT_API_KEY is not configured on the server',
      publicMessage: 'Humanize Pro is not configured on the server.',
    });
  }

  const safeModelType = normalizeModelType(modelType);

  logInfo('humbot.humanise.pro', 'Create task started', {
    modelType: safeModelType,
    inputChars: String(text || '').length,
  });

  try {
    const createRes = await fetchWithTimeout(`${HUMBOT_API_BASE}/create`, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ input: text, model_type: safeModelType }),
    });

    const createJson = await createRes.json().catch(() => null);
    const createErrCode = createJson?.error_code;
    const taskId = createJson?.data?.task_id;

    if (!createRes.ok || createErrCode !== 0 || !taskId) {
      throw createError({
        code: 'HUMBOT_CREATE_FAILED',
        status: 502,
        message: `Humbot create failed: http=${createRes.status} error_code=${createErrCode} error_msg=${createJson?.error_msg || ''}`.trim(),
        publicMessage: 'Humanize Pro failed to start. Please try again.',
        details: { httpStatus: createRes.status, response: createJson },
      });
    }

    logInfo('humbot.humanise.pro', 'Create task succeeded', { taskId });

    const maxPolls = getMaxPolls();
    const pollIntervalMs = getPollIntervalMs();

    for (let i = 0; i < maxPolls; i += 1) {
      const retrieveRes = await fetchWithTimeout(
        `${HUMBOT_API_BASE}/retrieve?task_id=${encodeURIComponent(taskId)}`,
        {
          method: 'GET',
          headers: { 'api-key': apiKey },
        }
      );

      const retrieveJson = await retrieveRes.json().catch(() => null);
      const errCode = retrieveJson?.err_code;
      const data = retrieveJson?.data;
      const subtaskStatus = String(data?.subtask_status || '').toLowerCase();
      const output = String(data?.output || '').trim();

      if (!retrieveRes.ok || (errCode != null && errCode !== 0)) {
        throw createError({
          code: 'HUMBOT_RETRIEVE_FAILED',
          status: 502,
          message: `Humbot retrieve failed: http=${retrieveRes.status} err_code=${errCode} err_msg=${retrieveJson?.err_msg || ''}`.trim(),
          publicMessage: 'Humanize Pro failed. Please try again.',
          details: { httpStatus: retrieveRes.status, response: retrieveJson },
        });
      }

      // Humbot sometimes returns a non-empty `output` even when `subtask_status` is "failed".
      // In that case we treat `output` as the best-available result and return it immediately.
      if (subtaskStatus === 'failed') {
        if (!output) {
          throw createError({
            code: 'HUMBOT_TASK_FAILED',
            status: 502,
            message: 'Humbot reported subtask_status=failed and returned empty output',
            publicMessage: 'Humanize Pro failed. Please try again.',
            details: { taskId, response: retrieveJson },
          });
        }

        logInfo('humbot.humanise.pro', 'Retrieve returned output but status=failed', {
          taskId,
          detectionResult: data?.detection_result,
          detectionScore: data?.detection_score,
          wordsUsed: data?.words_used,
        });

        return {
          humanisedText: output,
          cost: 0,
          provider: 'humbot',
          tier: 'pro',
          taskId,
          modelType: data?.mode || safeModelType,
          detectionResult: data?.detection_result,
          detectionScore: data?.detection_score,
          rawResponse: retrieveJson,
          warnings: ['HUMBOT_SUBTASK_FAILED_BUT_OUTPUT_PRESENT'],
        };
      }

      const isComplete =
        data?.task_status === true ||
        subtaskStatus === 'completed';

      if (isComplete) {
        if (!output) {
          throw createError({
            code: 'HUMBOT_EMPTY_OUTPUT',
            status: 502,
            message: 'Humbot returned empty output',
            publicMessage: 'Humanize Pro returned no text. Please try again.',
            details: { taskId, response: retrieveJson },
          });
        }

        logInfo('humbot.humanise.pro', 'Retrieve completed', {
          taskId,
          detectionResult: data?.detection_result,
          detectionScore: data?.detection_score,
          wordsUsed: data?.words_used,
        });

        return {
          humanisedText: output,
          cost: 0,
          provider: 'humbot',
          tier: 'pro',
          taskId,
          modelType: data?.mode || safeModelType,
          detectionResult: data?.detection_result,
          detectionScore: data?.detection_score,
          rawResponse: retrieveJson,
        };
      }

      if (i === 0 || i === Math.floor(maxPolls / 2)) {
        logInfo('humbot.humanise.pro', 'Retrieve pending', {
          taskId,
          poll: i + 1,
          maxPolls,
          subtaskStatus: data?.subtask_status,
        });
      }

      // Wait before next poll
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, pollIntervalMs));
    }

    throw createError({
      code: 'HUMBOT_POLL_TIMEOUT',
      status: 504,
      message: `Humbot did not complete within ${getMaxPolls()} polls`,
      publicMessage: 'Humanize Pro took too long. Please try again.',
      details: { taskId, maxPolls: getMaxPolls(), pollIntervalMs: getPollIntervalMs() },
    });
  } catch (error) {
    logError('humbot.humanise.pro', error, { humbotDetails: error?.details });
    throw error;
  }
}

