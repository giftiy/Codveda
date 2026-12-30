/** Initials in a circle. Decorative, because the name is always shown or labelled next to it. */
export function Avatar({ name }) {
  const words = name.trim().split(/\s+/);
  const initials = [words[0], words.length > 1 ? words.at(-1) : ''].map((word) => [...word][0] ?? '').join('');
  return <span className="avatar" aria-hidden="true">{initials.toUpperCase()}</span>;
}
