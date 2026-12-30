import { ArrowLeft, Check } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Brand } from '../components/Brand.jsx';
import { DemoLogin } from '../components/DemoLogin.jsx';
import { Button, ErrorMessage, Field, PasswordField } from '../components/ui.jsx';
import photo from '../images/collaboration.webp';
import './auth.css';

export default function AuthPage({ mode }) {
  const { user, login, signup } = useAuth();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const isSignup = mode === 'signup';
  const title = isSignup ? 'Create an account' : 'Log in';
  const details = error?.details ?? {};

  if (user) return <Navigate to="/dashboard" replace />;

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
    <div className="auth-page">
      <aside>
        <img src={photo} alt="" />
        <Brand />
        <div className="auth-message">
          <h2>{isSignup ? 'One place for your team’s work' : 'Pick up where your team left off'}</h2>
          <ul>
            <li><Check size={18} aria-hidden="true" />See task changes as they happen</li>
            <li><Check size={18} aria-hidden="true" />Chat inside each project</li>
            <li><Check size={18} aria-hidden="true" />Know what is due and who has it</li>
          </ul>
        </div>
      </aside>

      <main>
        <Link className="back" to="/"><ArrowLeft size={18} aria-hidden="true" />Back to home</Link>
        <div className="auth-form">
          <h1>{title}</h1>
          <p>
            {isSignup ? 'Already have an account? ' : 'New to TeamBoard? '}
            <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Log in' : 'Create an account'}</Link>
          </p>
          <form onSubmit={handleSubmit} noValidate>
            {isSignup && <Field label="Name" name="name" autoComplete="name" error={details.name} />}
            <Field label="Email" name="email" type="email" autoComplete="email" error={details.email} />
            <PasswordField label={isSignup ? 'Password (8 characters or more)' : 'Password'} name="password" autoComplete={isSignup ? 'new-password' : 'current-password'} error={details.password} />
            <ErrorMessage error={error} />
            <Button type="submit" variant="primary" busy={busy}>{busy ? 'Please wait…' : title}</Button>
          </form>
          <DemoLogin busy={busy} onLogin={(values) => submit(login, values)} />
        </div>
      </main>
    </div>
  );
}
