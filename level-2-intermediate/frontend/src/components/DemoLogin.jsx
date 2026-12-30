import { useApi } from '../useApi.js';
import { Button } from './ui.jsx';

/** One-click login for the demo accounts. Shows nothing when the server has demo mode turned off. */
export function DemoLogin({ onLogin, busy }) {
  const accounts = useApi('/auth/demo').data?.data ?? [];
  if (accounts.length === 0) return null;

  return (
    <section className="demo" aria-label="Demo accounts">
      <h2>Try the demo</h2>
      <ul>
        {accounts.map(({ name, email, password, about }) => (
          <li key={email}>
            <div>
              <strong>{name}</strong> ({about})<br />
              {email}<br />
              Password: {password}
            </div>
            <Button busy={busy} onClick={() => onLogin({ email, password })}>Demo as {name}</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
