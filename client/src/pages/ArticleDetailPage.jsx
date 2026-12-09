import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import {
  detectArticleApi,
  getArticleApi,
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

export function ArticleDetailPage() {
  const { id } = useParams();
  const [article, setArticle] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setError('');
      try {
        const data = await getArticleApi(id);
        if (!cancelled) setArticle(data.article);
      } catch (e) {
        if (!cancelled) setError(getErrorMessage(e, 'Failed to load article.'));
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function onHumaniseBeginner() {
    setError('');
    setInfo('');
    setBusy('humanise');
    try {
      const data = await humaniseArticleApi(id, 'beginner', article?.tone);
      setArticle(data.article);
      setInfo('Humanised (beginner) completed.');
    } catch (e) {
      setError(getErrorMessage(e, 'Humanisation failed.'));
    } finally {
      setBusy('');
    }
  }

  async function onHumanisePro() {
    setError('');
    setInfo('');
    setBusy('humanise');
    try {
      const data = await humaniseArticleApi(id, 'pro', article?.tone);
      setArticle(data.article);
      setInfo('Humanised (pro) completed.');
    } catch (e) {
      setError(getErrorMessage(e, 'Humanisation (pro) failed.'));
    } finally {
      setBusy('');
    }
  }

  async function onDetectBeginner() {
    setError('');
    setInfo('');
    setBusy('detect');
    try {
      const data = await detectArticleApi(id, 'beginner', article?.tone);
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
    <div className="space-y-4">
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

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Article</div>
          <h1 className="mt-1 text-xl font-semibold text-zinc-950 dark:text-zinc-50">
            {article?._id || id}
          </h1>
        </div>
        <button
          type="button"
          disabled
          className="rounded-xl bg-zinc-950 px-4 py-2 text-sm font-medium text-white opacity-60 dark:bg-white dark:text-zinc-950"
        >
          Edit
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              Content
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              Raw / Humanised / Edited
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-2 dark:border-zinc-800 dark:bg-zinc-900/40">
            <div className="flex flex-wrap items-center gap-2">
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
          </div>

          <div className="mt-6 space-y-3 text-sm text-zinc-600 dark:text-zinc-400">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onHumaniseBeginner}
                  disabled={busy === 'humanise' || !article?._id}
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
                  disabled={busy === 'detect' || !article?._id}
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
              </div>

              <div className="space-y-4">
                <div>
                  <div className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Generated Article
                  </div>
                  <MarkdownArticle
                    markdown={article?.rawContent || ''}
                    fallback="No generated content available yet."
                  />
                </div>

                {article?.humanisedContent ? (
                  <div>
                    <div className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      Humanised Version
                    </div>
                    <MarkdownArticle markdown={article.humanisedContent} />
                  </div>
                ) : null}

                {article?.editedContent ? (
                  <div>
                    <div className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      Edited Version
                    </div>
                    <MarkdownArticle markdown={article.editedContent} />
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              Details
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Focus Keyword
                </div>
                <div className="mt-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-200">
                  {article?.keyword || '-'}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Status
                </div>
                <div className="mt-2 inline-flex rounded-full bg-zinc-100 px-2 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                  {article?.status || 'loading'}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Cost (placeholder)
                </div>
                <div className="mt-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-200">
                  ${article?.costs?.totalCost ?? 0}
                </div>
              </div>
              {article?.humanisedAt ? (
                <div>
                  <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Humanised At
                  </div>
                  <div className="mt-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-200">
                    {new Date(article.humanisedAt).toLocaleString()}
                  </div>
                </div>
              ) : null}
              <div>
                <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Detection Score
                </div>
                <div className="mt-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-200">
                  {article?.detectionScore ?? '-'}
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

