import { FileText, LayoutGrid, Moon, PlusSquare, Sparkles, Sun } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';

import { AuramIcon, AuramWordmark } from '../brand/AuramBrand.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';

const linkBase =
  'group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors';

function Sidebar() {
  const { user } = useAuth();

  return (
    <aside className="hidden w-[280px] flex-none bg-zinc-950 p-5 text-zinc-200 md:block">
      <div className="mb-6 flex items-center gap-3">
        <AuramIcon className="h-10 w-10" variant="dark" />
        <div className="min-w-0">
          <div className="truncate text-xs text-zinc-400">AI Content</div>
        </div>
      </div>

      <div className="mb-6 rounded-2xl bg-white/5 p-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-fuchsia-500 to-indigo-500" />
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-white">
              {user?.username || '—'}
            </div>
            <div className="truncate text-xs text-zinc-400">{user?.email || '—'}</div>
          </div>
        </div>
      </div>

      <nav className="space-y-1">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `${linkBase} ${
              isActive
                ? 'bg-white text-zinc-950'
                : 'text-zinc-300 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          <LayoutGrid className="h-4 w-4 opacity-90" />
          Dashboard
        </NavLink>
        <NavLink
          to="/articles"
          className={({ isActive }) =>
            `${linkBase} ${
              isActive
                ? 'bg-white text-zinc-950'
                : 'text-zinc-300 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          <FileText className="h-4 w-4 opacity-90" />
          Articles
        </NavLink>
        <NavLink
          to="/generate"
          className={({ isActive }) =>
            `${linkBase} ${
              isActive
                ? 'bg-white text-zinc-950'
                : 'text-zinc-300 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          <PlusSquare className="h-4 w-4 opacity-90" />
          Generate
        </NavLink>
        <NavLink
          to="/prompt-lab"
          className={({ isActive }) =>
            `${linkBase} ${
              isActive
                ? 'bg-white text-zinc-950'
                : 'text-zinc-300 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          <Sparkles className="h-4 w-4 opacity-90" />
          Prompt Lab
        </NavLink>
      </nav>
    </aside>
  );
}

function TopBar() {
  const { logout, user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950 md:px-6">
      <div className="md:hidden">
        <div className="flex items-center gap-2">
          <AuramIcon className="h-7 w-7" variant={theme === 'dark' ? 'dark' : 'light'} />
          <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">auram</div>
        </div>
      </div>
      <div className="hidden md:block">
        <AuramWordmark className="h-8 w-auto" variant={theme === 'dark' ? 'dark' : 'light'} />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <div className="hidden text-xs text-zinc-600 dark:text-zinc-400 md:block">
          {user?.username || ''}
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-900 shadow-sm hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-900"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          {theme === 'dark' ? 'Dark' : 'Light'}
        </button>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-zinc-900 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100"
        >
          Logout
        </button>
      </div>
    </header>
  );
}

export function Layout() {
  return (
    <div className="flex h-full overflow-hidden bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <TopBar />
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

