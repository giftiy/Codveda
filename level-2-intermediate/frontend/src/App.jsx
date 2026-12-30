import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { Button, Loading } from './components/ui.jsx';
import AuthPage from './pages/AuthPage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';
import UsersPage from './pages/UsersPage.jsx';

// Hides the page from other roles. The API enforces the same rule.
function AdminOnly({ children }) {
  const { user } = useAuth();
  return user?.role === 'admin' ? children : <Navigate to="/" replace />;
}

export default function App() {
  const { user, loading, logout } = useAuth();

  return (
    <>
      <header className="site-header">
        <div className="container header-row">
          <Link className="brand" to="/">Stockroom</Link>
          <nav aria-label="Main">
            <NavLink to="/">Products</NavLink>
            {user?.role === 'admin' && <NavLink to="/users">Users</NavLink>}
            {user && <span className="user-name">{user.name}</span>}
            {user && <Button onClick={logout}>Log out</Button>}
            {!user && !loading && <NavLink to="/login">Log in</NavLink>}
          </nav>
        </div>
      </header>
      <main className="container">
        {loading ? <Loading /> : (
          <Routes>
            <Route path="/" element={<ProductsPage />} />
            <Route path="/login" element={<AuthPage key="login" mode="login" />} />
            <Route path="/signup" element={<AuthPage key="signup" mode="signup" />} />
            <Route path="/users" element={<AdminOnly><UsersPage /></AdminOnly>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
    </>
  );
}
