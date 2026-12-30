import { useState } from 'react';
import { Button, ErrorMessage, Modal } from './ui.jsx';

/**
 * A modal form that handles its own saving and error states.
 * `children` receives the field errors returned by the API.
 */
export function FormModal({ title, submitLabel, onSubmit, onClose, children }) {
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit(Object.fromEntries(new FormData(event.currentTarget)));
      onClose();
    } catch (failure) {
      setError(failure);
      setSaving(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        {children(error?.details ?? {})}
        <ErrorMessage error={error} />
        <div className="actions">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" busy={saving}>{saving ? 'Saving…' : submitLabel}</Button>
        </div>
      </form>
    </Modal>
  );
}
