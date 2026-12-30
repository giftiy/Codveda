import { lazy, Suspense } from 'react';
import { Link, Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { NotificationBell } from './components/NotificationBell.jsx';
import { Button, Loading } from './components/ui.jsx';
import AuthPage from './pages/AuthPage.jsx';

// Each page is a separate file that the browser downloads when it is first opened.
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const ProjectPage = lazy(() => import('./pages/ProjectPage.jsx'));
const UsersPage = lazy(() => import('./pages/UsersPage.jsx'));

// Hides pages from other users. The API enforces the same rules.
function RequireUser({ role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return role && user.role !== role ? <Navigate to="/" replace /> : <Outlet />;
}

export default function App() {
  const { user, loading, logout } = useAuth();

  return (
    <>
      <header className="site-header">
        <div className="container header-row">
          <Link className="brand" to="/">TeamBoard</Link>
          {user && (
            <nav aria-label="Main">
              <NavLink to="/">Projects</NavLink>
              {user.role === 'admin' && <NavLink to="/users">Users</NavLink>}
              <NotificationBell />
              <span className="user-name">{user.name}</span>
              <Button onClick={logout}>Log out</Button>
            </nav>
          )}
        </div>
      </header>
      <main className="container">
        {loading ? <Loading /> : (
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/login" element={<AuthPage key="login" mode="login" />} />
              <Route path="/signup" element={<AuthPage key="signup" mode="signup" />} />
              <Route element={<RequireUser />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/projects/:id" element={<ProjectPage />} />
              </Route>
              <Route element={<RequireUser role="admin" />}>
                <Route path="/users" element={<UsersPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        )}
      </main>
    </>
  );
}
