import Anthropic from '@anthropic-ai/sdk';

import { GENERATION_SYSTEM_PROMPT } from '../prompts/generationPrompt.js';
import { createError } from '../utils/httpError.js';
import { logError, logInfo } from '../utils/logger.js';

function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

function getModel() {
  return process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514';
}

function extractText(content) {
  if (!Array.isArray(content)) return "";
  return content
    .filter((b) => b?.type === "text" && typeof b.text === "string")
    .map((b) => b.text)
    .join("\n")
    .trim();
}

function computeCost(usage) {
  if (!usage) return 0;
  const inputTokens = usage.input_tokens || 0;
  const outputTokens = usage.output_tokens || 0;

  // Example pricing from your guide (per 1M tokens).
  const inputCost = (inputTokens / 1_000_000) * 3.0;
  const outputCost = (outputTokens / 1_000_000) * 15.0;
  return parseFloat((inputCost + outputCost).toFixed(6));
}

export async function callClaude(systemPrompt, userPrompt, maxTokens = 4000) {
  const client = getClient();
  const model = getModel();

  if (!client || !process.env.ANTHROPIC_API_KEY) {
    throw createError({
      code: 'CLAUDE_AUTH_CONFIG_ERROR',
      status: 500,
      message: 'ANTHROPIC_API_KEY is not configured on the server',
      publicMessage: 'Claude generation is not configured on the server.',
    });
  }

  logInfo('claude.call', 'Calling Claude', { maxTokens, model });

  const response = await client.messages.create({
    model,
    max_tokens: maxTokens,
    system: [
      {
        type: 'text',
        text: systemPrompt,
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [{ role: 'user', content: userPrompt }],
  });

  const content = extractText(response.content);
  const inputTokens = response.usage?.input_tokens || 0;
  const outputTokens = response.usage?.output_tokens || 0;
  const cost = computeCost(response.usage || {});

  logInfo('claude.call', 'Claude response', {
    inputTokens,
    outputTokens,
    cost,
  });

  return {
    content,
    inputTokens,
    outputTokens,
    cost,
  };
}

export async function callClaudeWithRetry(
  systemPrompt,
  userPrompt,
  maxTokens = 4000,
  retries = 2,
) {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await callClaude(systemPrompt, userPrompt, maxTokens);
    } catch (err) {
      const status = err?.statusCode || err?.status;
      logError("claude.retry", err, { attempt, status });

      if (status === 429 && attempt < retries) {
        const wait = Math.pow(2, attempt) * 1000;
        await new Promise((r) => setTimeout(r, wait));
        // eslint-disable-next-line no-continue
        continue;
      }

      if ([500, 503].includes(status) && attempt < retries) {
        await new Promise((r) => setTimeout(r, 2000));
        // eslint-disable-next-line no-continue
        continue;
      }
      throw createError({
        code: "CLAUDE_CALL_FAILED",
        status: status || 502,
        message: err?.message || "Claude call failed",
        publicMessage: "Content generation failed, please try again.",
      });
    }
  }
  throw createError({
    code: "CLAUDE_CALL_FAILED",
    status: 502,
    message: "Claude call failed after retries",
    publicMessage: "Content generation failed, please try again.",
  });
}

export async function generateOutline(inputs, seoData) {
  const userPrompt = `
Generate an article outline for:
Keyword: ${inputs.keyword}
Tags: ${inputs.tags?.join(", ") || ""}
Audience: ${inputs.targetAudience || ""}
Tone: ${inputs.tone || "conversational"}
Word count: ${inputs.wordCount || 1100}
SEO data: Volume ${seoData?.searchVolume}, Difficulty ${seoData?.difficulty}
Related keywords: ${(seoData?.relatedKeywords || []).join(", ")}

Return: H1 title, list of H2 sections with H3 subheadings, FAQ topics, CTA direction.
  `;

  return callClaudeWithRetry(GENERATION_SYSTEM_PROMPT, userPrompt, 800);
}

export async function generateFullArticle(inputs, seoData, outlineContent) {
  const userPrompt = `
Using this outline:
${outlineContent}

Write the full SEO article.
Keyword: ${inputs.keyword}
Meta description: ${inputs.metaDescription || ""}
Tags: ${inputs.tags?.join(", ") || ""}
Tone: ${inputs.tone || "conversational"}
Target word count: ${inputs.wordCount || 1100} words

Return clean markdown with # H1, ## H2, ### H3.
Include bullet lists, FAQ section, and conclusion.

Important:
- Do NOT use AI-cliché words/phrases (see system rules).
- Preserve natural sentence rhythm and structural variety (see system rules).
  `;

  return callClaudeWithRetry(GENERATION_SYSTEM_PROMPT, userPrompt, 3000);
}

export async function optimiseArticleContent(
  articleMarkdown,
  keyword,
  tags = [],
) {
  const userPrompt = `
Optimise this article for SEO. Rules:
- Use "${keyword}" naturally 4-6 times total
- Include every tag at least once: ${tags.join(", ")}
- Ensure keyword appears in first 100 words
- Add [STAT: description] placeholders where data would strengthen claims
- Check all H2/H3 headings are descriptive and keyword-relevant
- Do not change the structure or word count significantly

Human writing rules:
- Preserve the existing sentence rhythm + paragraph variety.
- Do NOT introduce AI-cliché words/phrases (see system rules).
- Keep contractions and the “human” texture intact.

Article:
${articleMarkdown}
  `;

  return callClaudeWithRetry(GENERATION_SYSTEM_PROMPT, userPrompt, 3000);
}

export async function generateFromCustomPrompt({
  customPrompt,
  keyword,
  tags = [],
  tone,
  targetAudience,
  wordCount,
  metaDescription,
}) {
  // User-provided prompt is the main instruction.
  // We append structured context + hard output constraints for consistent markdown.
  const userPrompt = `
User prompt (follow this exactly):
${customPrompt}

Context (use if helpful; do not contradict the user prompt):
- Primary keyword: ${keyword}
- Tags: ${tags.join(', ') || 'N/A'}
- Tone: ${tone || 'conversational'}
- Target audience: ${targetAudience || 'N/A'}
- Target word count: ${wordCount || 1100}
- Meta description (optional): ${metaDescription || 'N/A'}

Hard output constraints:
- Return ONLY clean markdown.
- Use # H1, ## H2, ### H3 where appropriate.
- Do not include explanations, analysis, or code fences.
`;

  return callClaudeWithRetry(GENERATION_SYSTEM_PROMPT, userPrompt, 3000);
}
