import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { RequireAuth } from './components/auth/RequireAuth.jsx';
import { Layout } from './components/layout/Layout.jsx';
import { ArticlesPage } from './pages/ArticlesPage.jsx';
import { ArticleDetailPage } from './pages/ArticleDetailPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { GeneratePage } from './pages/GeneratePage.jsx';
import { PromptLabPage } from './pages/PromptLabPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<RequireAuth />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/articles" element={<ArticlesPage />} />
            <Route path="/articles/:id" element={<ArticleDetailPage />} />
            <Route path="/generate" element={<GeneratePage />} />
            <Route path="/prompt-lab" element={<PromptLabPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
