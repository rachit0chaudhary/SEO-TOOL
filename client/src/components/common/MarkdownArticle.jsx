import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export function MarkdownArticle({ markdown, fallback = 'No content available yet.' }) {
  const content = markdown || '';
  if (!content.trim()) {
    return (
      <div className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        {fallback}
      </div>
    );
  }

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ ...props }) => (
          <h1
            {...props}
            className="mt-4 text-2xl font-bold leading-snug text-zinc-950 dark:text-zinc-50"
          />
        ),
        h2: ({ ...props }) => (
          <h2
            {...props}
            className="mt-5 text-xl font-semibold leading-snug text-zinc-950 dark:text-zinc-50"
          />
        ),
        h3: ({ ...props }) => (
          <h3
            {...props}
            className="mt-4 text-lg font-semibold leading-snug text-zinc-950 dark:text-zinc-50"
          />
        ),
        p: ({ ...props }) => (
          <p
            {...props}
            className="mb-3 leading-relaxed text-zinc-700 dark:text-zinc-200"
          />
        ),
        ul: ({ ...props }) => (
          <ul {...props} className="mb-3 list-disc pl-6 text-zinc-700 dark:text-zinc-200" />
        ),
        ol: ({ ...props }) => (
          <ol {...props} className="mb-3 list-decimal pl-6 text-zinc-700 dark:text-zinc-200" />
        ),
        li: ({ ...props }) => (
          <li {...props} className="mb-1 leading-relaxed" />
        ),
        blockquote: ({ ...props }) => (
          <blockquote
            {...props}
            className="my-4 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-200"
          />
        ),
        code: ({ ...props }) => (
          <code
            {...props}
            className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-sm text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100"
          />
        ),
        pre: ({ ...props }) => (
          <pre
            {...props}
            className="my-4 overflow-auto rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-100"
          />
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

