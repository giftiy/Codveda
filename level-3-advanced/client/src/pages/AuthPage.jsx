import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Button, ErrorMessage, Field } from '../components/ui.jsx';

export default function AuthPage({ mode }) {
  const { user, login, signup } = useAuth();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const isSignup = mode === 'signup';
  const title = isSignup ? 'Create an account' : 'Log in';
  const details = error?.details ?? {};

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError(null);
    try {
      await (isSignup ? signup(values) : login(values));
    } catch (failure) {
      setError(failure);
      setBusy(false);
    }
  }

  return (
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
    </section>
  );
}
