import { useEffect, useMemo, useState } from 'react';

import { getDashboardStatsApi } from '../api/dashboardApi.js';

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.error?.message ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

function formatCost(value) {
  return `$${Number(value || 0).toFixed(3)}`;
}

export function DashboardPage() {
  const [stats, setStats] = useState({
    totalGenerated: 0,
    totalHumanised: 0,
    avgDetectionScore: null,
    totalApiCost: 0,
    recentArticles: [],
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setError('');
      setIsLoading(true);
      try {
        const data = await getDashboardStatsApi();
        if (!cancelled) setStats(data.stats || {});
      } catch (e) {
        if (!cancelled) setError(getErrorMessage(e, 'Failed to load dashboard stats.'));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const services = useMemo(
    () => [
      { label: 'Claude Generation', value: stats.totalGenerated || 0, color: 'bg-indigo-500' },
      { label: 'Humaniser', value: stats.totalHumanised || 0, color: 'bg-fuchsia-500' },
      { label: 'Avg Detection', value: stats.avgDetectionScore ?? '-', color: 'bg-amber-500' },
      { label: 'Total Cost', value: formatCost(stats.totalApiCost), color: 'bg-emerald-500' },
    ],
    [stats]
  );

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-zinc-950 dark:text-zinc-50">
            Overview
          </h1>
          <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Live data from backend dashboard stats.
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
            Active Services
          </div>
          <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Your automation at a glance
          </div>

          <div className="mt-4 space-y-3">
            {services.map((s) => (
              <div key={s.label} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`h-2.5 w-2.5 rounded-full ${s.color}`} />
                  <div className="text-sm text-zinc-800 dark:text-zinc-200">
                    {s.label}
                  </div>
                </div>
                <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  {isLoading ? '...' : s.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                Generate Articles
              </div>
              <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Create new content for your site
              </div>
            </div>
            <button
              type="button"
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-900 shadow-sm hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-900"
              disabled
            >
              View all →
            </button>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {[
              { title: 'SEO Article', desc: 'Optimized for search', tint: 'from-emerald-500/15 to-emerald-500/0' },
              { title: 'News Article', desc: 'Real-world events', tint: 'from-indigo-500/15 to-indigo-500/0' },
              { title: 'YouTube', desc: 'Video to blog post', tint: 'from-fuchsia-500/15 to-fuchsia-500/0' },
            ].map((c) => (
              <div
                key={c.title}
                className="rounded-2xl border border-zinc-200 bg-gradient-to-b p-4 shadow-sm dark:border-zinc-800"
                style={{ backgroundImage: `linear-gradient(to bottom, var(--tw-gradient-stops))` }}
              >
                <div className={`rounded-2xl bg-gradient-to-b ${c.tint} p-4`}>
                  <div className="h-2 w-20 rounded bg-zinc-200 dark:bg-zinc-800" />
                  <div className="mt-2 h-2 w-28 rounded bg-zinc-200 dark:bg-zinc-800" />
                  <div className="mt-4 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                    {c.title}
                  </div>
                  <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                    {c.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Generated</div>
          <div className="mt-1 text-3xl font-semibold text-zinc-950 dark:text-zinc-50">
            {isLoading ? '...' : stats.totalGenerated || 0}
          </div>
          <div className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">
            Total generated articles
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Humanised</div>
          <div className="mt-1 text-3xl font-semibold text-zinc-950 dark:text-zinc-50">
            {isLoading ? '...' : stats.totalHumanised || 0}
          </div>
          <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            Articles with humanised content
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
            Cost + Detection
          </div>
          <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Live averages from your account
          </div>
          <div className="mt-4 space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
            <div className="flex items-center justify-between">
              <span>Avg detection score</span>
              <span className="font-semibold">
                {isLoading ? '...' : stats.avgDetectionScore ?? '-'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Total API cost</span>
              <span className="font-semibold">
                {isLoading ? '...' : formatCost(stats.totalApiCost)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
          Recent Articles
        </div>
        <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Latest 5 items from backend
        </div>
        <div className="mt-4 space-y-2">
          {isLoading ? (
            <div className="text-sm text-zinc-500 dark:text-zinc-400">Loading recent articles...</div>
          ) : (stats.recentArticles || []).length === 0 ? (
            <div className="text-sm text-zinc-500 dark:text-zinc-400">No articles yet.</div>
          ) : (
            (stats.recentArticles || []).map((a) => (
              <div
                key={a._id}
                className="flex items-center justify-between rounded-xl border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                    {a.generatedTitle || a.keyword || 'Untitled'}
                  </div>
                  <div className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                    {a.status}
                  </div>
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  {a.detectionScore ?? '-'}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

