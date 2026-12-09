import { createError } from "../utils/httpError.js";
import { logError, logInfo } from "../utils/logger.js";
import { zeroGptFetch } from "../utils/zeroGptFetch.js";

const ZERO_GPT_API_BASE = "https://api.zerogpt.com/api";

const DETECT_COST_PER_1100_WORDS = Number(
  process.env.ZEROGPT_DETECT_BEGINNER_COST_PER_1100 || 0.0374,
);

function wordCount(text) {
  return String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function estimateDetectCost(text) {
  const words = wordCount(text);
  const cost = (words / 1100) * DETECT_COST_PER_1100_WORDS;
  return Number(cost.toFixed(6));
}

function parsePercentage(value) {
  if (value == null) return null;
  const s = String(value);
  const cleaned = s.replace(/[^0-9.]/g, "");
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return null;
  return num;
}

export async function detectBeginner({ text, tone }) {
  const apiKey = process.env.ZEROGPT_API_KEY;
  if (!apiKey) {
    throw createError({
      code: "ZEROGPT_AUTH_CONFIG_ERROR",
      status: 500,
      message: "ZEROGPT_API_KEY is not configured on the server",
      publicMessage: "AI detection is not configured on the server.",
    });
  }

  const wordsIn = wordCount(text);
  const estimatedCost = estimateDetectCost(text);

  logInfo("zerogpt.detect.beginner", "Request started", { wordsIn, tone });

  try {
    const res = await zeroGptFetch(`${ZERO_GPT_API_BASE}/detect/detectText`, {
      method: "POST",
      headers: {
        ApiKey: apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input_text: text,
      }),
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => "");
      throw createError({
        code: "ZEROGPT_DETECT_HTTP_ERROR",
        status: 502,
        message: `ZeroGPT detect failed: ${res.status} ${bodyText}`.trim(),
        publicMessage: "Detection failed. Please try again.",
        details: { httpStatus: res.status, response: bodyText },
      });
    }

    const json = await res.json();
    const fakePercentage = parsePercentage(json?.data?.fakePercentage);

    // Your app scoring rule: 0-100, lower = more human.
    // ZeroGPT returns "fakePercentage" (AI-like percentage). Lower => more human.
    const detectionScore =
      fakePercentage == null
        ? null
        : Math.max(0, Math.min(100, fakePercentage));

    logInfo("zerogpt.detect.beginner", "Request succeeded", {
      fakePercentage,
      detectionScore,
      estimatedCost,
    });

    return {
      detectionScore,
      provider: "zerogpt",
      tier: "beginner",
      cost: estimatedCost,
      wordsIn,
      rawResponse: json,
    };
  } catch (error) {
    logError("zerogpt.detect.beginner", error, {
      wordsIn,
      zerogptDetails: error?.details,
    });
    throw error;
  }
}
