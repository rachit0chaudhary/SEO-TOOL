import { useState } from 'react';

import {
  detectArticleApi,
  generateArticleApi,
  humaniseArticleApi,
} from '../api/articleApi.js';
import { MarkdownArticle } from '../components/common/MarkdownArticle.jsx';

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.error?.message ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export function GeneratePage() {
  const [form, setForm] = useState({
    keyword: 'carpooling service',
    tags: 'carpool app, ride sharing',
    metaDescription: 'Cut commute costs with ride sharing.',
    tone: 'conversational',
    targetAudience: 'Urban professionals',
    wordCount: 900,
  });
  const [article, setArticle] = useState(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState('');

  const rawMarkdown = article?.rawContent || '';
  const humanisedMarkdown = article?.humanisedContent || '';

  async function onGenerate() {
    setError('');
    setInfo('');
    setBusy('generate');
    try {
      const payload = {
        keyword: form.keyword,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        metaDescription: form.metaDescription,
        tone: form.tone,
        targetAudience: form.targetAudience,
        wordCount: Number(form.wordCount),
      };
      const data = await generateArticleApi(payload);
      setArticle(data.article);
      setInfo('Article generated successfully.');
    } catch (e) {
      setError(getErrorMessage(e, 'Generation failed.'));
    } finally {
      setBusy('');
    }
  }

  async function onHumaniseBeginner() {
    if (!article?._id) return;
    setError('');
    setInfo('');
    setBusy('humanise');
    try {
      const data = await humaniseArticleApi(
        article._id,
        'beginner',
        article?.tone || form.tone
      );
      setArticle(data.article);
      setInfo('Humanised (beginner) completed.');
    } catch (e) {
      setError(getErrorMessage(e, 'Humanisation failed.'));
    } finally {
      setBusy('');
    }
  }

  async function onHumanisePro() {
    if (!article?._id) return;
    setError('');
    setInfo('');
    setBusy('humanise');
    try {
      const data = await humaniseArticleApi(article._id, 'pro', article?.tone || form.tone);
      setArticle(data.article);
      setInfo('Humanised (pro) completed.');
    } catch (e) {
      setError(getErrorMessage(e, 'Humanisation (pro) failed.'));
    } finally {
      setBusy('');
    }
  }

  async function onDetectBeginner() {
    if (!article?._id) return;
    setError('');
    setInfo('');
    setBusy('detect');
    try {
      const data = await detectArticleApi(
        article._id,
        'beginner',
        article?.tone || form.tone
      );
      setArticle(data.article);
      setInfo('AI detection (beginner) completed.');
    } catch (e) {
      setError(getErrorMessage(e, 'Detection failed.'));
    } finally {
      setBusy('');
    }
  }

  function onProComingSoon(name) {
    setError('');
    setInfo(`${name} is coming soon.`);
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-hidden">
      <div>
        <h1 className="text-xl font-semibold text-zinc-950 dark:text-zinc-50">
          Generate
        </h1>
        <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Real generation flow with Humanize/Detect beginner actions.
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      ) : null}
      {info ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          {info}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
            New Article
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onHumaniseBeginner}
              disabled={!article?._id || busy === 'humanise'}
              className="rounded-xl bg-zinc-950 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-white dark:text-zinc-950"
            >
              {busy === 'humanise' ? 'Humanizing…' : 'Humanize'}
            </button>
            <button
              type="button"
              onClick={onHumanisePro}
              disabled={!article?._id}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-700 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200"
            >
              Humanize Pro
            </button>
            <button
              type="button"
              onClick={onDetectBeginner}
              disabled={!article?._id || busy === 'detect'}
              className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {busy === 'detect' ? 'Detecting…' : 'Detect AI'}
            </button>
            <button
              type="button"
              onClick={() => onProComingSoon('AI Detection Pro')}
              disabled={!article?._id}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-700 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200"
            >
              Detect AI Pro
            </button>
            {article?.detectionScore != null ? (
              <span className="ml-auto rounded-full bg-zinc-100 px-2 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                Score: {article.detectionScore}
              </span>
            ) : null}
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-2 dark:border-zinc-800 dark:bg-zinc-900/40">
            {['H2', 'H3', 'B', 'I', '•', '1.', '↩'].map((t) => (
              <button
                key={t}
                type="button"
                className="rounded-lg px-2 py-1 text-xs font-medium text-zinc-700 hover:bg-white dark:text-zinc-200 dark:hover:bg-zinc-950"
                disabled
              >
                {t}
              </button>
            ))}
          </div>

          <div className="mt-6 space-y-5 pr-2">
            <div>
              <div className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Generated Article
              </div>
              <MarkdownArticle
                markdown={rawMarkdown}
                fallback="Generated content will appear here after you click Generate."
              />
            </div>

            {humanisedMarkdown ? (
              <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50/70 p-4 dark:border-emerald-800 dark:bg-emerald-950/20">
                <div className="mb-2 flex items-center gap-2">
                  <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
                    Humanized
                  </span>
                  <div className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                    Humanised Version
                  </div>
                </div>
                <MarkdownArticle markdown={humanisedMarkdown} />
              </div>
            ) : null}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                Details
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                AI Assistant
              </div>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Tags
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <input
                    placeholder="tag1, tag2"
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                    value={form.tags}
                    onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                  />
                  <select
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                    value={form.tone}
                    onChange={(e) => setForm((f) => ({ ...f, tone: e.target.value }))}
                  >
                    <option value="conversational">Conversational (Human-like)</option>
                    <option value="standard">Standard</option>
                    <option value="formal">Formal</option>
                    <option value="academic">Academic</option>
                    <option value="creative">Creative</option>
                    <option value="simple">Simple</option>
                    <option value="engineer">Engineer</option>
                    <option value="doctor">Doctor</option>
                    <option value="lawyer">Lawyer</option>
                    <option value="teenager">Teenager</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Focus Keyword
                </label>
                <input
                  placeholder="No focus keyword"
                  className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                  value={form.keyword}
                  onChange={(e) => setForm((f) => ({ ...f, keyword: e.target.value }))}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Meta Description
                </label>
                <textarea
                  rows={4}
                  className="mt-2 w-full resize-none rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                  value={form.metaDescription}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, metaDescription: e.target.value }))
                  }
                />
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Target Audience
                </label>
                <input
                  className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                  value={form.targetAudience}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, targetAudience: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Word Count
                </label>
                <input
                  type="number"
                  min={300}
                  max={5000}
                  className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                  value={form.wordCount}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, wordCount: Number(e.target.value) || 0 }))
                  }
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onGenerate}
            disabled={busy === 'generate'}
            className="w-full rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm disabled:opacity-60"
          >
            {busy === 'generate' ? 'Generating…' : 'Generate Article'}
          </button>
        </aside>
      </div>
    </div>
  );
}

