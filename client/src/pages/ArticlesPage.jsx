import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { listArticlesApi } from '../api/articleApi.js';

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.error?.message ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString();
}

export function ArticlesPage() {
  const [rows, setRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setError('');
      setIsLoading(true);
      try {
        const data = await listArticlesApi();
        if (!cancelled) setRows(data.articles || []);
      } catch (e) {
        if (!cancelled) setError(getErrorMessage(e, 'Failed to load articles.'));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-zinc-950 dark:text-zinc-50">
            Articles
          </h1>
          <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Browse your generated content.
          </div>
        </div>
        <Link
          to="/generate"
          className="rounded-xl bg-zinc-950 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-zinc-900 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100"
        >
          Generate new
        </Link>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-zinc-700 dark:bg-zinc-900/40 dark:text-zinc-300">
            <tr>
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Keyword</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Detection</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-zinc-500 dark:text-zinc-400">
                  Loading articles...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-zinc-500 dark:text-zinc-400">
                  No articles yet. Generate your first article.
                </td>
              </tr>
            ) : rows.map((r) => (
              <tr
                key={r._id}
                className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40"
              >
                <td className="px-4 py-3 font-medium text-zinc-950 dark:text-zinc-50">
                  {r.generatedTitle || r.keyword || 'Untitled'}
                </td>
                <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                  {r.keyword}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                    {r.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                  {r.detectionScore ?? '-'}
                </td>
                <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                  {formatDate(r.createdAt)}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to={`/articles/${r._id}`}
                    className="text-sm font-medium text-zinc-950 hover:underline dark:text-zinc-50"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

