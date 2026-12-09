import { useState } from 'react';

import {
  customGenerateArticleApi,
  detectArticleApi,
  humaniseArticleApi,
} from '../api/articleApi.js';
import { MarkdownArticle } from '../components/common/MarkdownArticle.jsx';

const EXAMPLE_PROMPTS = [
  {
    id: 'seo-blog',
    title: 'SEO Blog Draft',
    prompt:
      'Write a full SEO blog article about the provided keyword.\n' +
      'Use clear # / ## / ### markdown headings.\n' +
      'Include:\n' +
      '- bullet lists\n' +
      '- an FAQ section (5 questions)\n' +
      '- a short conclusion\n' +
      'Make it sound natural and human.\n',
  },
  {
    id: 'landing',
    title: 'Conversion Landing Page',
    prompt:
      'Create a conversion-focused landing page in markdown for the keyword.\n' +
      'Include a short hero section, features list, and a FAQ.\n' +
      'Keep paragraphs varied and conversational.\n',
  },
  {
    id: 'rewrite',
    title: 'Human Rewriter',
    prompt:
      'Rewrite the content below to be more human and easier to read.\n' +
      'Preserve structure, keep contractions, and avoid robotic phrasing.\n' +
      'Output ONLY markdown.\n\n' +
      '[PASTE TEXT HERE]\n',
  },
];

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.error?.message ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export function PromptLabPage() {
  const [form, setForm] = useState({
    prompt: EXAMPLE_PROMPTS[0].prompt,
  });

  const [article, setArticle] = useState(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState('');
  const promptChars = String(form.prompt || '').length;

  async function onCustomGenerate() {
    setError('');
    setInfo('');
    setBusy('generate');
    try {
      const payload = {
        prompt: form.prompt,
      };
      const data = await customGenerateArticleApi(payload);
      setArticle(data.article);
      setInfo('Custom generation completed.');
    } catch (e) {
      setError(getErrorMessage(e, 'Custom generation failed.'));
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
      const data = await humaniseArticleApi(article._id, 'beginner');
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
      const data = await humaniseArticleApi(article._id, 'pro');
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
      const data = await detectArticleApi(article._id, 'beginner');
      setArticle(data.article);
      setInfo('AI detection (beginner) completed.');
    } catch (e) {
      setError(getErrorMessage(e, 'Detection failed.'));
    } finally {
      setBusy('');
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-zinc-950 dark:text-zinc-50">Prompt Lab</h1>
        <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Enter your own Claude prompt, generate content, then use Humanize / Detect.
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

      <div className="space-y-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">Custom Prompt</div>

          <div className="mt-3 grid gap-2">
            {EXAMPLE_PROMPTS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setForm((f) => ({ ...f, prompt: p.prompt }))}
                className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-3 py-2 text-left text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-900"
              >
                <span>{p.title}</span>
                <span className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400">Use</span>
              </button>
            ))}
          </div>

          <textarea
            rows={14}
            className="mt-4 w-full resize-none rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            value={form.prompt}
            onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))}
          />

          <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            Characters: {promptChars}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onCustomGenerate}
              disabled={busy === 'generate'}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm disabled:opacity-60"
            >
              {busy === 'generate' ? 'Generating…' : 'Generate with Prompt'}
            </button>
          </div>
        </div>

      {article?._id ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onHumaniseBeginner}
              disabled={busy === 'humanise'}
              className="rounded-xl bg-zinc-950 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-white dark:text-zinc-950"
            >
              {busy === 'humanise' ? 'Humanizing…' : 'Humanize'}
            </button>
            <button
              type="button"
              onClick={onHumanisePro}
              disabled={busy === 'humanise'}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-700 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200"
            >
              Humanize Pro
            </button>
            <button
              type="button"
              onClick={onDetectBeginner}
              disabled={busy === 'detect'}
              className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {busy === 'detect' ? 'Detecting…' : 'Detect AI'}
            </button>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_1fr]">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
              <div className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Generated Article
              </div>
              <MarkdownArticle markdown={article?.rawContent || ''} fallback="No content." />
            </div>

            <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50/70 p-4 dark:border-emerald-800 dark:bg-emerald-950/20">
              <div className="mb-2 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                Humanised Version
              </div>
              <MarkdownArticle
                markdown={article?.humanisedContent || ''}
                fallback="Click Humanize to generate the humanised version."
              />
            </div>
          </div>
        </div>
      ) : null}
      </div>
    </div>
  );
}

