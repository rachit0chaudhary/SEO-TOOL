import { createError } from './httpError.js';

export function validateGenerateInputs(body) {
  const b = body || {};
  const keyword = typeof b.keyword === 'string' ? b.keyword.trim() : '';
  if (!keyword) {
    throw createError({
      code: 'VALIDATION_KEYWORD_REQUIRED',
      status: 400,
      message: 'keyword is required',
      publicMessage: 'Please provide a primary keyword.',
    });
  }

  const wordCount = b.wordCount == null ? 1100 : Number(b.wordCount);
  if (!Number.isFinite(wordCount) || wordCount < 300 || wordCount > 5000) {
    throw createError({
      code: 'VALIDATION_WORDCOUNT_RANGE',
      status: 400,
      message: 'wordCount must be between 300 and 5000',
      publicMessage: 'Word count must be between 300 and 5000.',
    });
  }

  return {
    keyword,
    tags: Array.isArray(b.tags) ? b.tags.map(String) : [],
    metaDescription: b.metaDescription ? String(b.metaDescription) : undefined,
    tone: b.tone ? String(b.tone) : 'conversational',
    targetAudience: b.targetAudience ? String(b.targetAudience) : undefined,
    wordCount,
  };
}

export function validateCustomGenerateInputs(body) {
  const b = body || {};

  // Prompt Lab is prompt-first; keyword can be embedded in the prompt.
  // We keep a keyword field for storage/search, but we don't require it.
  const keyword =
    typeof b.keyword === 'string' && b.keyword.trim()
      ? b.keyword.trim()
      : 'custom_prompt';

  const prompt = typeof b.prompt === 'string' ? b.prompt.trim() : '';
  if (!prompt) {
    throw createError({
      code: 'VALIDATION_PROMPT_REQUIRED',
      status: 400,
      message: 'prompt is required',
      publicMessage: 'Please provide a prompt for Claude.',
    });
  }

  const MAX_PROMPT_CHARS = Number(process.env.CUSTOM_PROMPT_MAX_CHARS || 8000);
  if (prompt.length > MAX_PROMPT_CHARS) {
    throw createError({
      code: 'VALIDATION_PROMPT_TOO_LONG',
      status: 400,
      message: `prompt too long (max ${MAX_PROMPT_CHARS} chars)`,
      publicMessage: `Prompt is too long. Please keep it under ${MAX_PROMPT_CHARS} characters.`,
      details: { max: MAX_PROMPT_CHARS, actual: prompt.length },
    });
  }

  // Optional; prompt can specify length. Keep a safe default for storage.
  const wordCount =
    b.wordCount == null || b.wordCount === ''
      ? 1100
      : Number(b.wordCount);
  if (!Number.isFinite(wordCount) || wordCount < 300 || wordCount > 5000) {
    throw createError({
      code: 'VALIDATION_WORDCOUNT_RANGE',
      status: 400,
      message: 'wordCount must be between 300 and 5000',
      publicMessage: 'Word count must be between 300 and 5000.',
    });
  }

  return {
    keyword,
    tags: Array.isArray(b.tags) ? b.tags.map(String) : [],
    metaDescription: b.metaDescription ? String(b.metaDescription) : undefined,
    tone: b.tone ? String(b.tone) : 'conversational',
    targetAudience: b.targetAudience ? String(b.targetAudience) : undefined,
    wordCount,
    prompt,
  };
}

