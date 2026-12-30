import { CalendarClock, TriangleAlert } from 'lucide-react';
import { describeDue } from '../format.js';

export function DueDate({ date, status }) {
  if (!date) return null;
  const { label, late } = describeDue(date, status);
  const Icon = late ? TriangleAlert : CalendarClock;
  return <span className={late ? 'due late' : 'due'}><Icon size={14} aria-hidden="true" />{label}</span>;
}
