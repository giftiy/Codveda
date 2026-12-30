import { useEffect, useId, useRef } from 'react';

export function Button({ variant = '', type = 'button', busy = false, children, ...props }) {
  return (
    <button type={type} className={`button ${variant}`} disabled={busy} {...props}>
      {children}
    </button>
  );
}

/** Label, control and error message. `as` can be "input", "select" or "textarea". */
export function Field({ label, error, as: Control = 'input', ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Control id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...props} />
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  );
}

export function Loading({ children = 'Loading…' }) {
  return <p className="status" role="status"><span className="spinner" aria-hidden="true" />{children}</p>;
}

export function ErrorMessage({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="error-message" role="alert">
      <span>{error.message}</span>
      {onRetry && <Button onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} aria-label={title} onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}
