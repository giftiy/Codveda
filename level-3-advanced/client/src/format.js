const pad = (number) => String(number).padStart(2, '0');

/** The user's local date as YYYY-MM-DD, the format used for due dates. */
export function toDateString(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Noon avoids the day shifting when the browser applies its time zone.
const parseDay = (text) => new Date(`${text}T12:00:00`);

export function formatDay(text, options = { day: 'numeric', month: 'short' }) {
  return parseDay(text).toLocaleDateString('en', options);
}

/** Describes a due date: { label, late }. Finished tasks are never late. */
export function describeDue(dueDate, status) {
  const days = Math.round((parseDay(dueDate) - parseDay(toDateString(new Date()))) / 86_400_000);
  if (status === 'done') return { label: `Due ${formatDay(dueDate)}`, late: false };
  if (days < 0) return { label: `${-days} ${days === -1 ? 'day' : 'days'} late`, late: true };
  if (days === 0) return { label: 'Due today', late: false };
  if (days === 1) return { label: 'Due tomorrow', late: false };
  return { label: `Due ${formatDay(dueDate)}`, late: false };
}

export function timeAgo(isoDate) {
  const minutes = Math.floor((Date.now() - new Date(isoDate)) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`;
  return new Date(isoDate).toLocaleDateString('en', { day: 'numeric', month: 'short' });
}
