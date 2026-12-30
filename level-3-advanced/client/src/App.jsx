import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { Loading } from './components/ui.jsx';

// Each page is a separate file that the browser downloads when it is first opened.
const LandingPage = lazy(() => import('./pages/LandingPage.jsx'));
const AuthPage = lazy(() => import('./pages/AuthPage.jsx'));
const AppLayout = lazy(() => import('./components/AppLayout.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage.jsx'));
const ProjectPage = lazy(() => import('./pages/ProjectPage.jsx'));
const MyTasksPage = lazy(() => import('./pages/MyTasksPage.jsx'));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'));
const UsersPage = lazy(() => import('./pages/UsersPage.jsx'));

// Hides pages from other users. The API enforces the same rules.
function RequireUser() {
  return useAuth().user ? <AppLayout /> : <Navigate to="/login" replace />;
}

function RequireAdmin() {
  return useAuth().user.role === 'admin' ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;

  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <LandingPage />} />
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/signup" element={<AuthPage key="signup" mode="signup" />} />
        <Route element={<RequireUser />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:id" element={<ProjectPage />} />
          <Route path="/tasks" element={<MyTasksPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route element={<RequireAdmin />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
