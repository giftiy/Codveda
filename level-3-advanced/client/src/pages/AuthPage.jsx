import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { DemoLogin } from '../components/DemoLogin.jsx';
import { Button, ErrorMessage, Field } from '../components/ui.jsx';

export default function AuthPage({ mode }) {
  const { user, login, signup } = useAuth();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const isSignup = mode === 'signup';
  const title = isSignup ? 'Create an account' : 'Log in';
  const details = error?.details ?? {};

  if (user) return <Navigate to="/" replace />;

  async function submit(action, values) {
    setBusy(true);
    setError(null);
    try {
      await action(values);
    } catch (failure) {
      setError(failure);
      setBusy(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    submit(isSignup ? signup : login, Object.fromEntries(new FormData(event.currentTarget)));
  }

  return (
    <div className="auth-layout">
      <section className="about">
        <h2>What is TeamBoard?</h2>
        <p>TeamBoard helps a team plan and finish work together in one place.</p>
        <ul>
          <li><strong>Projects:</strong> create a project and add your team by email.</li>
          <li><strong>Tasks:</strong> give each task a person, a priority and a status.</li>
          <li><strong>Live updates:</strong> everyone sees changes immediately, without reloading.</li>
          <li><strong>Chat and notifications:</strong> talk inside the project, and know when a task is yours.</li>
        </ul>
      </section>
      <section className="auth-card">
        <h1>{title}</h1>
        <form onSubmit={handleSubmit} noValidate>
          {isSignup && <Field label="Name" name="name" autoComplete="name" error={details.name} />}
          <Field label="Email" name="email" type="email" autoComplete="email" error={details.email} />
          <Field label={isSignup ? 'Password (8 characters or more)' : 'Password'} name="password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} error={details.password} />
          <ErrorMessage error={error} />
          <Button type="submit" variant="primary" busy={busy}>{busy ? 'Please wait…' : title}</Button>
        </form>
        <p>
          {isSignup ? 'Already have an account? ' : 'New here? '}
          <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Log in' : 'Create an account'}</Link>
        </p>
        <DemoLogin busy={busy} onLogin={(values) => submit(login, values)} />
      </section>
    </div>
  );
}
