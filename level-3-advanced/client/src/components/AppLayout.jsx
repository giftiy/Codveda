import { FolderKanban, LayoutDashboard, ListTodo, LogOut, Settings, Users } from 'lucide-react';
import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Avatar } from './Avatar.jsx';
import { Brand } from './Brand.jsx';
import { NotificationBell } from './NotificationBell.jsx';
import { Loading } from './ui.jsx';

const links = [
  { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', Icon: FolderKanban },
  { to: '/tasks', label: 'My tasks', Icon: ListTodo },
  { to: '/users', label: 'Users', Icon: Users, role: 'admin' },
  { to: '/settings', label: 'Settings', Icon: Settings },
];

/** Frame for every page after login. The sidebar becomes a bottom bar on small screens. */
export default function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="app">
      <aside className="sidebar">
        <Brand />
        <nav aria-label="Main">
          {links.filter(({ role }) => !role || role === user.role).map(({ to, label, Icon }) => (
            <NavLink key={to} to={to}><Icon size={20} aria-hidden="true" />{label}</NavLink>
          ))}
        </nav>
        <button type="button" className="logout" onClick={logout}><LogOut size={20} aria-hidden="true" />Log out</button>
      </aside>
      <div className="content">
        <header className="topbar">
          <Brand />
          <NotificationBell />
          <span className="who"><Avatar name={user.name} /><span>{user.name}</span></span>
        </header>
        <main>
          <Suspense fallback={<Loading />}><Outlet /></Suspense>
        </main>
      </div>
    </div>
  );
}
