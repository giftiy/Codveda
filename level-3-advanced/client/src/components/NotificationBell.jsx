import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useSocketEvent } from '../socket.jsx';
import { useApi } from '../useApi.js';
import { Button } from './ui.jsx';

export function NotificationBell() {
  const { data, reload } = useApi('/notifications');
  const [open, setOpen] = useState(false);
  const { items = [], unread = 0 } = data?.data ?? {};

  useSocketEvent('notification:new', reload);
  useSocketEvent('connect', reload); // catch up after a lost connection

  async function toggle() {
    setOpen(!open);
    if (open || unread === 0) return;
    await api('/notifications/read', { method: 'POST' }).catch(() => {});
    reload();
  }

  return (
    <div className="notifications">
      <Button aria-expanded={open} onClick={toggle}>
        Notifications{unread > 0 && <span className="badge">{unread}</span>}
      </Button>
      {open && (
        <ul>
          {items.length === 0 && <li>Nothing yet. You are notified when someone assigns you a task.</li>}
          {items.map((item) => (
            <li key={item.id}>
              <Link to={`/projects/${item.projectId}`} onClick={() => setOpen(false)}>{item.text}</Link>
              <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
