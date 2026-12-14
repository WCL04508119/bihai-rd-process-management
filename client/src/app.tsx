import { lazy, Suspense, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';

import { Skeleton } from '@client/src/components/ui/skeleton';
import { AuthProvider } from '@client/src/auth/AuthContext';
import RequireAuth from '@client/src/auth/RequireAuth';

import Layout from './components/Layout';
import DashboardPage from './pages/dashboard/DashboardPage';
import NotFound from './pages/NotFound/NotFound';

const LoginPage = lazy(() => import('./pages/login/LoginPage'));

const ProjectsPage = lazy(() => import('./pages/projects/ProjectsPage'));
const ProjectCreatePage = lazy(() => import('./pages/projects/ProjectCreatePage'));
const ProjectImportPage = lazy(() => import('./pages/projects/ProjectImportPage'));
const ProjectDetailPage = lazy(() => import('./pages/projects/ProjectDetailPage'));
const ExperimentsPage = lazy(() => import('./pages/experiments/ExperimentsPage'));
const ExperimentCreatePage = lazy(() => import('./pages/experiments/ExperimentCreatePage'));
const ExperimentDetailPage = lazy(() => import('./pages/experiments/ExperimentDetailPage'));
const TestingPage = lazy(() => import('./pages/testing/TestingPage'));
const SamplesPage = lazy(() => import('./pages/samples/SamplesPage'));
const PlansPage = lazy(() => import('./pages/plans/PlansPage'));
const ArchivesPage = lazy(() => import('./pages/archives/ArchivesPage'));
const CoreDocsPage = lazy(() => import('./pages/core-docs/CoreDocsPage'));
const KnowledgePage = lazy(() => import('./pages/knowledge/KnowledgePage'));
const AdminPage = lazy(() => import('./pages/admin/AdminPage'));

const PageFallback = () => (
  <div className="space-y-4 p-1">
    <Skeleton className="h-7 w-1/4" />
    <Skeleton className="h-4 w-2/5" />
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-[88px] w-full" />
      ))}
    </div>
    <Skeleton className="h-64 w-full" />
  </div>
);

const page = (node: ReactNode) => <Suspense fallback={<PageFallback />}>{node}</Suspense>;

const RoutesComponent = () => {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={page(<LoginPage />)} />
        <Route
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
        <Route index element={<DashboardPage />} />
        <Route path="projects" element={page(<ProjectsPage />)} />
        <Route path="projects/new" element={page(<ProjectCreatePage />)} />
        <Route path="projects/import" element={page(<ProjectImportPage />)} />
        <Route path="projects/:id" element={page(<ProjectDetailPage />)} />
        <Route path="experiments" element={page(<ExperimentsPage />)} />
        <Route path="experiments/new" element={page(<ExperimentCreatePage />)} />
        <Route path="experiments/:id" element={page(<ExperimentDetailPage />)} />
        <Route path="testing" element={page(<TestingPage />)} />
        <Route path="samples" element={page(<SamplesPage />)} />
        <Route path="plans" element={page(<PlansPage />)} />
        <Route path="archives" element={page(<ArchivesPage />)} />
        <Route path="core-docs" element={page(<CoreDocsPage />)} />
        <Route path="knowledge" element={page(<KnowledgePage />)} />
        <Route path="admin" element={page(<AdminPage />)} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AuthProvider>
  );
};

export default RoutesComponent;
