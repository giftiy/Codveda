import { Bell } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { timeAgo } from '../format.js';
import { useSocketEvent } from '../socket.jsx';
import { useApi } from '../useApi.js';

export function NotificationBell() {
  const { data, reload } = useApi('/notifications');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { items = [], unread = 0 } = data?.data ?? {};

  useSocketEvent('notification:new', reload);
  useSocketEvent('connect', reload); // catch up after a lost connection

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (event.key === 'Escape' || (event.type === 'pointerdown' && !ref.current.contains(event.target))) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  async function toggle() {
    setOpen(!open);
    if (open || unread === 0) return;
    await api('/notifications/read', { method: 'POST' }).catch(() => {});
    reload();
  }

  return (
    <div className="notifications" ref={ref}>
      <button type="button" className="icon-button" aria-expanded={open} aria-label={`Notifications, ${unread} unread`} onClick={toggle}>
        <Bell size={20} aria-hidden="true" />
        {unread > 0 && <span className="badge">{unread}</span>}
      </button>
      {open && (
        <ul>
          {items.length === 0 && <li>Nothing yet. You are notified when someone assigns you a task.</li>}
          {items.map((item) => (
            <li key={item.id}>
              <Link to={`/projects/${item.projectId}`} onClick={() => setOpen(false)}>{item.text}</Link>
              <time dateTime={item.createdAt}>{timeAgo(item.createdAt)}</time>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
