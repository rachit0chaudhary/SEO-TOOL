import { createError } from "../utils/httpError.js";
import { logError, logInfo } from "../utils/logger.js";
import { zeroGptFetch } from "../utils/zeroGptFetch.js";

const ZERO_GPT_API_BASE = "https://api.zerogpt.com/api";

const HUMANISE_COST_PER_1100_WORDS = Number(
  process.env.ZEROGPT_HUMANISE_BEGINNER_COST_PER_1100 || 0.01265,
);

function wordCount(text) {
  return String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function estimateHumaniseCost(text) {
  const words = wordCount(text);
  const cost = (words / 1100) * HUMANISE_COST_PER_1100_WORDS;
  return Number(cost.toFixed(6));
}

function mapToneToZeroGPT(tone) {
  // ZeroGPT tones (from your docs): Standard, Academic, Fluent, Formal, Simple, Creative, Engineer, Doctor, Lawyer, Teenager
  const t = String(tone || "").toLowerCase();

  if (t.includes("formal") || t.includes("authorit")) return "Formal";
  if (t.includes("engineer")) return "Engineer";
  if (t.includes("doctor")) return "Doctor";
  if (t.includes("lawyer")) return "Lawyer";
  if (t.includes("teen")) return "Teenager";
  if (t.includes("academic")) return "Academic";
  if (t.includes("creative")) return "Creative";
  if (t.includes("casual") || t.includes("simple")) return "Simple";
  if (t.includes("conversational") || t.includes("fluent")) return "Fluent";

  return "Standard";
}

function resolveGenSpeed(wordsInOriginal) {
  const mode = String(process.env.ZEROGPT_HUMANISE_GEN_SPEED || "auto").toLowerCase();
  if (mode === "quick") return "quick";
  if (mode === "thinking") return "thinking";
  // auto: "thinking" is much slower on long inputs; cap range to reduce timeouts.
  if (wordsInOriginal >= 900 && wordsInOriginal <= 1200) return "thinking";
  return "quick";
}

function splitIntoChunksPreservingMarkdown(text, maxWordsPerChunk) {
  const safeMax = Number.isFinite(maxWordsPerChunk) && maxWordsPerChunk > 100 ? maxWordsPerChunk : 350;
  const lines = String(text || '').split('\n');
  const chunks = [];
  let buf = [];
  let bufWords = 0;

  function flush() {
    const s = buf.join('\n').trim();
    if (s) chunks.push(s);
    buf = [];
    bufWords = 0;
  }

  for (const line of lines) {
    const w = wordCount(line);
    // Avoid splitting inside headings by flushing before a new heading when buffer is sizable.
    if (/^#{1,3}\s+/.test(line) && bufWords >= Math.floor(safeMax * 0.6)) flush();

    if (bufWords + w > safeMax && buf.length) flush();
    buf.push(line);
    bufWords += w;
  }
  flush();
  return chunks.length ? chunks : [String(text || '').trim()];
}

function isStructuralLine(line) {
  const s = String(line || '').trim();
  if (!s) return true;
  return (
    /^#{1,6}\s+/.test(s) || // heading
    /^[-*+]\s+/.test(s) || // bullet
    /^\d+\.\s+/.test(s) || // numbered list
    /^>\s+/.test(s) || // quote
    /^```/.test(s) || // code fence
    /^\|.*\|$/.test(s) || // table row
    /^---+$/.test(s) || // separator
    /^\*\*.*\*\*$/.test(s) // standalone bold marker
  );
}

function parseMarkdownBlocks(markdown) {
  const lines = String(markdown || '').split('\n');
  const blocks = [];
  let buf = [];
  let inCodeFence = false;

  function flushParagraph() {
    if (!buf.length) return;
    blocks.push({ type: 'paragraph', text: buf.join('\n').trim() });
    buf = [];
  }

  for (const rawLine of lines) {
    const line = String(rawLine || '');
    const trimmed = line.trim();

    if (/^```/.test(trimmed)) {
      flushParagraph();
      inCodeFence = !inCodeFence;
      blocks.push({ type: 'structure', text: line });
      continue;
    }

    if (inCodeFence) {
      flushParagraph();
      blocks.push({ type: 'structure', text: line });
      continue;
    }

    if (!trimmed) {
      flushParagraph();
      blocks.push({ type: 'blank', text: '' });
      continue;
    }

    if (isStructuralLine(line)) {
      flushParagraph();
      blocks.push({ type: 'structure', text: line });
      continue;
    }

    buf.push(line);
  }

  flushParagraph();
  return blocks;
}

function groupParagraphBlocks(blocks, maxWordsPerChunk) {
  const safeMax = Number.isFinite(maxWordsPerChunk) && maxWordsPerChunk > 100 ? maxWordsPerChunk : 350;
  const groups = [];
  let current = [];
  let words = 0;

  blocks.forEach((b, idx) => {
    if (b.type !== 'paragraph') return;
    const w = wordCount(b.text);
    if (current.length && words + w > safeMax) {
      groups.push(current);
      current = [];
      words = 0;
    }
    current.push(idx);
    words += w;
  });

  if (current.length) groups.push(current);
  return groups;
}

function cleanupHumanisedText(text) {
  return String(text || '')
    .trim()
    .replace(/^```(?:markdown)?\s*\n?/i, '')
    .replace(/\n?```$/i, '');
}

async function humaniseOneChunk({ apiKey, zeroTone, genSpeed, chunkText }) {
  const zeroGPTInput = `Rewrite the content below as a humanised version.\nPreserve markdown structure (headings, subheadings, bullet lists, and numbered lists).\nOutput ONLY the rewritten markdown, with no extra commentary.\n\n${chunkText}`;

  const res = await zeroGptFetch(`${ZERO_GPT_API_BASE}/transform/paraphrase`, {
    method: "POST",
    headers: {
      ApiKey: apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      string: zeroGPTInput,
      wsId: "",
      skipRealtime: 1,
      tone: zeroTone,
      gen_speed: genSpeed,
    }),
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => "");
    throw createError({
      code: "ZEROGPT_HUMANISE_HTTP_ERROR",
      status: 502,
      message: `ZeroGPT humanise failed: ${res.status} ${bodyText}`.trim(),
      publicMessage: "Humanisation failed. Please try again.",
      details: { httpStatus: res.status, response: bodyText },
    });
  }

  const json = await res.json();
  const out = json?.data?.message ?? "";
  const cleanedOut = cleanupHumanisedText(out);

  return { cleanedOut, rawResponse: json };
}

export async function humaniseBeginner({ text, tone }) {
  const apiKey = process.env.ZEROGPT_API_KEY;
  if (!apiKey) {
    throw createError({
      code: "ZEROGPT_AUTH_CONFIG_ERROR",
      status: 500,
      message: "ZEROGPT_API_KEY is not configured on the server",
      publicMessage: "Humanisation is not configured on the server.",
    });
  }

  const zeroTone = mapToneToZeroGPT(tone);
  const wordsInOriginal = wordCount(text);
  const chunks = splitIntoChunksPreservingMarkdown(
    text,
    Number(process.env.ZEROGPT_HUMANISE_MAX_WORDS_PER_CHUNK || 350)
  );
  const wordsIn = wordCount(text);
  const estimatedCost = estimateHumaniseCost(text);
  const genSpeed = resolveGenSpeed(wordsInOriginal);

  logInfo("zerogpt.humanise.beginner", "Request started", {
    wordsIn,
    zeroTone,
    genSpeed,
    wordsInOriginal,
    chunks: chunks.length,
  });

  try {
    const blocks = parseMarkdownBlocks(text);
    const paragraphGroups = groupParagraphBlocks(
      blocks,
      Number(process.env.ZEROGPT_HUMANISE_MAX_WORDS_PER_CHUNK || 350)
    );

    const outputs = [];
    let lastRawResponse = null;

    for (const group of paragraphGroups) {
      const chunkText = group.map((idx) => blocks[idx].text).join('\n\n');
      // eslint-disable-next-line no-await-in-loop
      const { cleanedOut, rawResponse } = await humaniseOneChunk({
        apiKey,
        zeroTone,
        genSpeed,
        chunkText,
      });
      outputs.push({ group, cleanedOut });
      lastRawResponse = rawResponse;
    }

    // Replace only paragraph blocks; keep headings/lists/markdown structure untouched.
    outputs.forEach(({ group, cleanedOut }) => {
      const paras = cleanupHumanisedText(cleanedOut)
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean);

      group.forEach((blockIdx, i) => {
        // If ZeroGPT returns mismatched paragraph count, keep original to avoid structure breakage.
        blocks[blockIdx].text = paras[i] || blocks[blockIdx].text;
      });
    });

    const finalOut = blocks
      .map((b) => (b.type === 'blank' ? '' : b.text))
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    const wordsOut = wordCount(finalOut);

    logInfo("zerogpt.humanise.beginner", "Request succeeded", {
      wordsOut,
      estimatedCost,
    });

    return {
      humanisedText: finalOut,
      cost: estimatedCost,
      provider: "zerogpt",
      tier: "beginner",
      wordsIn,
      wordsOut,
      rawResponse: lastRawResponse,
    };
  } catch (error) {
    logError("zerogpt.humanise.beginner", error, {
      wordsIn,
      zerogptDetails: error?.details,
    });
    throw error;
  }
}
