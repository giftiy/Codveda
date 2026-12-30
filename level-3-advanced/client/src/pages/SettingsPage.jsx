import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Button, ErrorMessage, Field } from '../components/ui.jsx';

function SettingsForm({ title, submitLabel, savedText, onSubmit, children }) {
  const [state, setState] = useState({ error: null, saving: false, saved: false });

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setState({ error: null, saving: true, saved: false });
    try {
      await onSubmit(Object.fromEntries(new FormData(form)), form);
      setState({ error: null, saving: false, saved: true });
    } catch (error) {
      setState({ error, saving: false, saved: false });
    }
  }

  return (
    <section className="panel settings-form">
      <h2>{title}</h2>
      <form onSubmit={handleSubmit} noValidate>
        {children(state.error?.details ?? {})}
        <ErrorMessage error={state.error} />
        <div className="actions start">
          <Button type="submit" variant="primary" busy={state.saving}>{state.saving ? 'Saving…' : submitLabel}</Button>
          <span role="status" className="meta">{state.saved && savedText}</span>
        </div>
      </form>
    </section>
  );
}

export default function SettingsPage() {
  const { user, updateProfile, logout } = useAuth();

  return (
    <>
      <h1>Settings</h1>
      <SettingsForm title="Profile" submitLabel="Save profile" savedText="Profile saved" onSubmit={updateProfile}>
        {(errors) => (
          <>
            <Field label="Name" name="name" maxLength={80} autoComplete="name" defaultValue={user.name} error={errors.name} />
            <Field label="Email" value={user.email} readOnly />
          </>
        )}
      </SettingsForm>

      <SettingsForm
        title="Password"
        submitLabel="Change password"
        savedText="Password changed. Other devices are logged out."
        onSubmit={async (values, form) => {
          await api('/auth/password', { method: 'POST', body: values });
          form.reset();
        }}
      >
        {(errors) => (
          <>
            <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" error={errors.currentPassword} />
            <Field label="New password (8 characters or more)" name="newPassword" type="password" autoComplete="new-password" error={errors.newPassword} />
          </>
        )}
      </SettingsForm>

      <section className="panel settings-form">
        <h2>Session</h2>
        <Button onClick={logout}>Log out</Button>
      </section>
    </>
  );
}
