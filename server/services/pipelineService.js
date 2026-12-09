import { Article } from '../models/Article.js';
import { User } from '../models/User.js';
import { generateFullArticle, generateOutline, optimiseArticleContent } from './claudeService.js';
import { enrichSeoData } from './seoService.js';
import { logError, logInfo } from '../utils/logger.js';
import { PROMPT_VERSION } from '../prompts/generationPrompt.js';

function wordCountFromText(text) {
  if (!text) return 0;
  return String(text)
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export async function generateArticlePipeline({ userId, inputs }) {
  try {
    const costs = { total: 0 };
    logInfo('pipeline', 'Start generation', {
      userId,
      keyword: inputs.keyword,
      promptVersion: PROMPT_VERSION,
    });

    // Stage 1 — SEO data (placeholder for now)
    const seoData = await enrichSeoData({ keyword: inputs.keyword });
    logInfo('pipeline', 'SEO data fetched', { keyword: inputs.keyword });
    costs.seoCost = 0.002; // from your doc
    costs.total += costs.seoCost;

    // Stage 2 — Outline
    const outlineResult = await generateOutline(inputs, seoData);
    logInfo('pipeline', 'Outline generated', {
      inputTokens: outlineResult.inputTokens,
      outputTokens: outlineResult.outputTokens,
      cost: outlineResult.cost,
    });
    costs.claudeOutline = outlineResult.cost;
    costs.total += outlineResult.cost;

    // Stage 3 — Full article
    const articleResult = await generateFullArticle(inputs, seoData, outlineResult.content);
    logInfo('pipeline', 'Draft generated', {
      inputTokens: articleResult.inputTokens,
      outputTokens: articleResult.outputTokens,
      cost: articleResult.cost,
    });
    costs.claudeArticle = articleResult.cost;
    costs.total += articleResult.cost;

    // Stage 4 — SEO optimisation
    const optimisedResult = await optimiseArticleContent(
      articleResult.content,
      inputs.keyword,
      inputs.tags || []
    );
    logInfo('pipeline', 'Article optimised', {
      inputTokens: optimisedResult.inputTokens,
      outputTokens: optimisedResult.outputTokens,
      cost: optimisedResult.cost,
    });
    costs.claudeOptimise = optimisedResult.cost;
    costs.total += optimisedResult.cost;

    const inputTokens =
      (outlineResult.inputTokens || 0) +
      (articleResult.inputTokens || 0) +
      (optimisedResult.inputTokens || 0);

    const outputTokens =
      (outlineResult.outputTokens || 0) +
      (articleResult.outputTokens || 0) +
      (optimisedResult.outputTokens || 0);

    const claudeCost =
      (costs.claudeOutline || 0) +
      (costs.claudeArticle || 0) +
      (costs.claudeOptimise || 0);

    const rawContent = optimisedResult.content || articleResult.content;
    const actualWordCount = wordCountFromText(rawContent);

    const article = await Article.create({
      userId,
      keyword: inputs.keyword,
      tags: inputs.tags || [],
      metaDescription: inputs.metaDescription,
      tone: inputs.tone || 'conversational',
      targetAudience: inputs.targetAudience,
      wordCount: inputs.wordCount || 1100,
      promptVersion: PROMPT_VERSION,
      seoData: {
        searchVolume: seoData.searchVolume ?? undefined,
        difficulty: seoData.difficulty ?? undefined,
        relatedKeywords: seoData.relatedKeywords || [],
      },
      rawContent,
      status: 'generated',
      costs: {
        claudeInputTokens: inputTokens,
        claudeOutputTokens: outputTokens,
        claudeCost,
        seoCost: costs.seoCost,
        totalCost: parseFloat((costs.total || 0).toFixed(6)),
      },
      generatedTitle: inputs.keyword,
      actualWordCount,
    });

    await User.findByIdAndUpdate(userId, {
      $inc: { totalArticlesGenerated: 1, totalCostIncurred: article.costs?.totalCost || 0 },
    });

    logInfo('pipeline', 'Article saved', {
      userId,
      articleId: article._id,
      totalCost: article.costs?.totalCost,
      promptVersion: PROMPT_VERSION,
    });

    return article;
  } catch (error) {
    logError('pipeline', error, { userId, keyword: inputs.keyword });
    throw error;
  }
}

