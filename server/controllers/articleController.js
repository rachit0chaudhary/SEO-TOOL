import { Article } from '../models/Article.js';
import { User } from '../models/User.js';
import { detectBeginner } from '../services/detectorService.js';
import { generateArticlePipeline } from '../services/pipelineService.js';
import { generateFromCustomPrompt } from '../services/claudeService.js';
import { humaniseBeginner } from '../services/humaniserService.js';
import { humaniseProHumbot } from '../services/humbotHumaniserService.js';
import { createError } from '../utils/httpError.js';
import { validateCustomGenerateInputs, validateGenerateInputs } from '../utils/validateInputs.js';
import { logError, logInfo } from '../utils/logger.js';
import { PROMPT_VERSION } from '../prompts/generationPrompt.js';

function ensureSupportedTier(tier, action) {
  const safeTier = String(tier || 'beginner');
  if (safeTier === 'beginner') return safeTier;
  if (safeTier === 'pro' || safeTier === 'pro_plus') {
    throw createError({
      code: `${action.toUpperCase()}_TIER_NOT_IMPLEMENTED`,
      status: 501,
      message: `${action} tier "${safeTier}" not implemented`,
      publicMessage: `${action} ${safeTier} is coming soon.`,
    });
  }
  throw createError({
    code: 'VALIDATION_INVALID_TIER',
    status: 400,
    message: `Invalid tier "${safeTier}"`,
    publicMessage: 'tier must be one of: beginner, pro, pro_plus.',
  });
}

function ensureSupportedHumaniseTier(tier) {
  const safeTier = String(tier || 'beginner');
  if (safeTier === 'beginner') return safeTier;
  if (safeTier === 'pro') return safeTier;
  if (safeTier === 'pro_plus') {
    throw createError({
      code: 'HUMANISE_TIER_NOT_IMPLEMENTED',
      status: 501,
      message: 'humanise tier "pro_plus" not implemented',
      publicMessage: 'Humanize Pro+ is coming soon.',
    });
  }
  throw createError({
    code: 'VALIDATION_INVALID_TIER',
    status: 400,
    message: `Invalid tier "${safeTier}"`,
    publicMessage: 'tier must be one of: beginner, pro, pro_plus.',
  });
}

function ensureSupportedDetectTier(tier) {
  // Detect remains beginner only for now.
  return ensureSupportedTier(tier, 'detect');
}

async function getOwnedArticleOrThrow(userId, articleId) {
  const article = await Article.findOne({ _id: articleId, userId });
  if (!article) {
    throw createError({
      code: 'ARTICLE_NOT_FOUND',
      status: 404,
      message: 'Article not found',
      publicMessage: 'Article not found.',
    });
  }
  return article;
}

export async function generate(req, res, next) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw createError({
        code: 'AUTH_REQUIRED',
        status: 401,
        message: 'Unauthorized',
        publicMessage: 'You must be logged in to generate articles.',
      });
    }

    logInfo('articleController.generate', 'Request received', {
      userId,
      keyword: req.body?.keyword,
      wordCount: req.body?.wordCount,
    });

    const inputs = validateGenerateInputs(req.body);
    const article = await generateArticlePipeline({ userId, inputs });
    logInfo('articleController.generate', 'Article generated', {
      userId,
      articleId: article._id,
      totalCost: article.costs?.totalCost,
    });
    res.status(201).json({ article });
  } catch (error) {
    logError('articleController.generate', error, { userId: req.user?.userId });
    next(error);
  }
}

function wordCountFromText(text) {
  if (!text) return 0;
  return String(text)
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export async function customGenerate(req, res, next) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw createError({
        code: 'AUTH_REQUIRED',
        status: 401,
        message: 'Unauthorized',
        publicMessage: 'You must be logged in to generate articles.',
      });
    }

    const inputs = validateCustomGenerateInputs(req.body);

    logInfo('articleController.customGenerate', 'Request received', {
      userId,
      keyword: inputs.keyword,
      wordCount: inputs.wordCount,
      promptChars: inputs.prompt.length,
      promptVersion: PROMPT_VERSION,
    });

    const result = await generateFromCustomPrompt({
      customPrompt: inputs.prompt,
      keyword: inputs.keyword,
      tags: inputs.tags || [],
      tone: inputs.tone,
      targetAudience: inputs.targetAudience,
      wordCount: inputs.wordCount,
      metaDescription: inputs.metaDescription,
    });

    const rawContent = result.content || '';
    if (!rawContent.trim()) {
      throw createError({
        code: 'CUSTOM_GENERATE_EMPTY',
        status: 502,
        message: 'Claude returned empty content',
        publicMessage: 'Human generation returned empty content. Please try again.',
        details: { resultKeys: Object.keys(result || {}) },
      });
    }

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
      customPrompt: inputs.prompt,
      rawContent,
      status: 'generated',
      costs: {
        claudeInputTokens: result.inputTokens,
        claudeOutputTokens: result.outputTokens,
        claudeCost: result.cost,
        seoCost: 0,
        humanisationCost: 0,
        detectionCost: 0,
        totalCost: result.cost,
      },
      generatedTitle: inputs.keyword,
      actualWordCount,
    });

    await User.findByIdAndUpdate(userId, {
      $inc: { totalArticlesGenerated: 1, totalCostIncurred: article.costs?.totalCost || 0 },
    });

    logInfo('articleController.customGenerate', 'Article generated', {
      userId,
      articleId: article._id,
      totalCost: article.costs?.totalCost,
      promptVersion: article.promptVersion,
    });

    res.status(201).json({ article });
  } catch (error) {
    logError('articleController.customGenerate', error, {
      userId: req.user?.userId,
      keyword: req.body?.keyword,
    });
    next(error);
  }
}

export async function humanise(req, res, next) {
  try {
    const userId = req.user?.userId;
    const { id } = req.params || {};
    const { tier: requestTier, tone: requestTone } = req.body || {};
    const tier = ensureSupportedHumaniseTier(requestTier);

    if (!userId) {
      throw createError({
        code: 'AUTH_REQUIRED',
        status: 401,
        message: 'Unauthorized',
        publicMessage: 'You must be logged in to humanise articles.',
      });
    }

    const article = await getOwnedArticleOrThrow(userId, id);
    if (!article.rawContent) {
      throw createError({
        code: 'ARTICLE_NO_RAW_CONTENT',
        status: 409,
        message: 'Article has no generated raw content',
        publicMessage: 'Generate content before humanising.',
      });
    }
    if (article.humanisedContent) {
      throw createError({
        code: 'ARTICLE_HUMANISED_IMMUTABLE',
        status: 409,
        message: 'humanisedContent is immutable once set',
        publicMessage: 'This article has already been humanised.',
      });
    }

    logInfo('articleController.humanise', 'Humanise request received', {
      userId,
      articleId: id,
      tier,
      tone: requestTone || article.tone,
    });

    const tone = requestTone || article.tone;
    const result =
      tier === 'pro'
        ? await humaniseProHumbot({
            text: article.rawContent,
            modelType: process.env.HUMBOT_MODEL_TYPE || 'Quick',
          })
        : await humaniseBeginner({
            text: article.rawContent,
            tone,
          });

    article.humanisedContent = result.humanisedText;
    article.humanisationTier = tier;
    article.humanisedAt = new Date();
    article.status = 'humanised';
    article.costs = article.costs || {};
    article.costs.humanisationCost = result.cost;
    article.costs.totalCost = Number(
      (
        (article.costs.claudeCost || 0) +
        (article.costs.seoCost || 0) +
        (article.costs.humanisationCost || 0) +
        (article.costs.detectionCost || 0)
      ).toFixed(6)
    );

    await article.save();

    logInfo('articleController.humanise', 'Humanise succeeded', {
      userId,
      articleId: id,
      cost: result.cost,
    });

    res.json({ article });
  } catch (error) {
    logError('articleController.humanise', error, {
      userId: req.user?.userId,
      articleId: req.params?.id,
      tier: req.body?.tier,
    });
    next(error);
  }
}

export async function detect(req, res, next) {
  try {
    const userId = req.user?.userId;
    const { id } = req.params || {};
    const { tier: requestTier, tone: requestTone } = req.body || {};
    const tier = ensureSupportedDetectTier(requestTier);

    if (!userId) {
      throw createError({
        code: 'AUTH_REQUIRED',
        status: 401,
        message: 'Unauthorized',
        publicMessage: 'You must be logged in to detect articles.',
      });
    }

    const article = await getOwnedArticleOrThrow(userId, id);
    const textToDetect = article.humanisedContent || article.editedContent || article.rawContent;
    if (!textToDetect) {
      throw createError({
        code: 'ARTICLE_NO_CONTENT_FOR_DETECTION',
        status: 409,
        message: 'No content available for detection',
        publicMessage: 'Generate or humanise content before detection.',
      });
    }

    logInfo('articleController.detect', 'Detect request received', {
      userId,
      articleId: id,
      tier,
      tone: requestTone || article.tone,
    });

    const result = await detectBeginner({ text: textToDetect, tone: requestTone || article.tone });

    article.detectionScore = result.detectionScore;
    article.detectionTier = 'beginner';
    article.detectionTool = 'zerogpt_beginner';
    article.detectedAt = new Date();
    article.status = 'detected';
    article.costs = article.costs || {};
    article.costs.detectionCost = result.cost;
    article.costs.totalCost = Number(
      (
        (article.costs.claudeCost || 0) +
        (article.costs.seoCost || 0) +
        (article.costs.humanisationCost || 0) +
        (article.costs.detectionCost || 0)
      ).toFixed(6)
    );

    await article.save();

    logInfo('articleController.detect', 'Detect succeeded', {
      userId,
      articleId: id,
      detectionScore: result.detectionScore,
      cost: result.cost,
    });

    res.json({ article });
  } catch (error) {
    logError('articleController.detect', error, {
      userId: req.user?.userId,
      articleId: req.params?.id,
      tier: req.body?.tier,
    });
    next(error);
  }
}

export async function list(req, res, next) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw createError({
        code: 'AUTH_REQUIRED',
        status: 401,
        message: 'Unauthorized',
        publicMessage: 'You must be logged in to view articles.',
      });
    }

    const articles = await Article.find({ userId })
      .sort({ createdAt: -1 })
      .lean();
    logInfo('articleController.list', 'Articles fetched', {
      userId,
      count: articles.length,
    });
    res.json({ articles });
  } catch (error) {
    logError('articleController.list', error, { userId: req.user?.userId });
    next(error);
  }
}

export async function getOne(req, res, next) {
  try {
    const userId = req.user?.userId;
    const { id } = req.params || {};
    if (!userId) {
      throw createError({
        code: 'AUTH_REQUIRED',
        status: 401,
        message: 'Unauthorized',
        publicMessage: 'You must be logged in to view this article.',
      });
    }

    const article = await Article.findOne({ _id: id, userId }).lean();
    if (!article) {
      throw createError({
        code: 'ARTICLE_NOT_FOUND',
        status: 404,
        message: 'Article not found',
        publicMessage: 'Article not found.',
      });
    }

    logInfo('articleController.getOne', 'Article fetched', { userId, articleId: id });
    res.json({ article });
  } catch (error) {
    logError('articleController.getOne', error, { userId: req.user?.userId, articleId: req.params?.id });
    next(error);
  }
}

export async function edit(req, res, next) {
  try {
    const userId = req.user?.userId;
    const { id } = req.params || {};
    const { editedContent } = req.body || {};

    if (!userId) {
      throw createError({
        code: 'AUTH_REQUIRED',
        status: 401,
        message: 'Unauthorized',
        publicMessage: 'You must be logged in to edit articles.',
      });
    }

    if (typeof editedContent !== 'string') {
      throw createError({
        code: 'VALIDATION_EDITED_CONTENT_TYPE',
        status: 400,
        message: 'editedContent must be a string',
        publicMessage: 'Edited content must be text.',
      });
    }

    const article = await Article.findOneAndUpdate(
      { _id: id, userId },
      { $set: { editedContent, status: 'edited' } },
      { new: true }
    ).lean();

    if (!article) {
      throw createError({
        code: 'ARTICLE_NOT_FOUND',
        status: 404,
        message: 'Article not found',
        publicMessage: 'Article not found.',
      });
    }

    logInfo('articleController.edit', 'Article edited', { userId, articleId: id });
    res.json({ article });
  } catch (error) {
    logError('articleController.edit', error, { userId: req.user?.userId, articleId: req.params?.id });
    next(error);
  }
}

export async function remove(req, res, next) {
  try {
    const userId = req.user?.userId;
    const { id } = req.params || {};

    if (!userId) {
      throw createError({
        code: 'AUTH_REQUIRED',
        status: 401,
        message: 'Unauthorized',
        publicMessage: 'You must be logged in to delete articles.',
      });
    }

    const deleted = await Article.findOneAndDelete({ _id: id, userId }).lean();
    if (!deleted) {
      throw createError({
        code: 'ARTICLE_NOT_FOUND',
        status: 404,
        message: 'Article not found',
        publicMessage: 'Article not found.',
      });
    }

    logInfo('articleController.remove', 'Article deleted', { userId, articleId: id });
    res.json({ ok: true });
  } catch (error) {
    logError('articleController.remove', error, { userId: req.user?.userId, articleId: req.params?.id });
    next(error);
  }
}

