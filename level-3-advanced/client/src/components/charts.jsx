import { useState } from 'react';
import { formatDay } from '../format.js';
import { STATUSES } from './TaskBoard.jsx';

const longDay = { weekday: 'long', day: 'numeric', month: 'long' };
const SERIES = [['added', 'Added'], ['completed', 'Completed']];

/** Line graph of added and completed tasks. `days` is [{ date, added, completed }], oldest first. */
export function TrendChart({ days }) {
  // An even maximum keeps the middle grid line on a whole number.
  const max = Math.max(4, Math.ceil(Math.max(...days.flatMap((day) => [day.added, day.completed])) / 2) * 2);
  const x = (index) => ((index + 0.5) / days.length) * 100;
  const y = (value) => (value / max) * 100;

  return (
    <figure className="chart">
      <ul className="legend">
        {SERIES.map(([key, label]) => <li key={key}><span className={`line-key ${key}`} />{label}</li>)}
      </ul>
      <div className="plot">
        {[max, max / 2, 0].map((tick) => (
          <div key={tick} className="grid-line" style={{ bottom: `${y(tick)}%` }}><span>{tick}</span></div>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {SERIES.map(([key]) => (
            <polyline key={key} className={key} points={days.map((day, index) => `${x(index)},${100 - y(day[key])}`).join(' ')} />
          ))}
        </svg>
        <ol>
          {days.map((day, index) => (
            <li key={day.date} tabIndex={0} aria-label={`${formatDay(day.date, longDay)}: ${day.added} added, ${day.completed} completed`}>
              {SERIES.map(([key]) => <span key={key} className={`point ${key}`} style={{ bottom: `${y(day[key])}%` }} />)}
              <div className="tooltip" aria-hidden="true">
                {formatDay(day.date, longDay)}
                {SERIES.map(([key, label]) => <div key={key}><span className={`line-key ${key}`} /><strong>{day[key]}</strong> {label.toLowerCase()}</div>)}
              </div>
              {(days.length - 1 - index) % 3 === 0 && <span className="day" aria-hidden="true">{formatDay(day.date)}</span>}
            </li>
          ))}
        </ol>
      </div>
      <details>
        <summary>Show as table</summary>
        <table>
          <thead><tr><th>Day</th><th>Added</th><th>Completed</th></tr></thead>
          <tbody>
            {days.map((day) => <tr key={day.date}><td>{formatDay(day.date, longDay)}</td><td>{day.added}</td><td>{day.completed}</td></tr>)}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

const RADIUS = 100 / (2 * Math.PI); // makes the circumference 100, so lengths are percentages
const GAP = 1;

/** Donut of tasks by status. `counts` is { todo, in_progress, done }. */
export function StatusDonut({ counts }) {
  const [active, setActive] = useState(null);
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  if (total === 0) return <p className="meta">Add a task to see the split by status.</p>;

  const percent = (status) => Math.round((counts[status] / total) * 100);
  const parts = Object.keys(STATUSES).filter((status) => counts[status] > 0);
  const gap = parts.length > 1 ? GAP : 0;
  let offset = 0;

  return (
    <figure className="donut">
      <div className="ring">
        <svg viewBox="0 0 40 40" aria-hidden="true">
          {parts.map((status) => {
            const share = (counts[status] / total) * 100;
            const start = offset;
            offset += share;
            return (
              <circle
                key={status}
                className={`status-${status} ${active && active !== status ? 'faded' : ''}`}
                cx="20" cy="20" r={RADIUS}
                strokeDasharray={`${Math.max(share - gap, 0.5)} 100`}
                strokeDashoffset={-start}
                onPointerEnter={() => setActive(status)}
                onPointerLeave={() => setActive(null)}
              />
            );
          })}
        </svg>
        <p><strong>{percent(active ?? 'done')}%</strong>{STATUSES[active ?? 'done'].toLowerCase()}</p>
      </div>
      <ul>
        {Object.entries(STATUSES).map(([status, label]) => (
          <li key={status}><span className={`swatch status-${status}`} />{label}<strong>{counts[status]}</strong></li>
        ))}
      </ul>
    </figure>
  );
}

/** Horizontal bars of open tasks per person. `rows` is [{ user, openTasks }], busiest first. */
export function WorkloadChart({ rows }) {
  if (rows.length === 0) return <p className="meta">No open tasks.</p>;
  const max = Math.max(...rows.map((row) => row.openTasks));

  return (
    <ul className="workload">
      {rows.map(({ user, openTasks }) => (
        <li key={user?.id ?? 'none'}>
          <span>{user?.name ?? 'Unassigned'}</span>
          <span className="track"><span className="bar" style={{ width: `${(openTasks / max) * 100}%` }} /><strong>{openTasks}</strong></span>
        </li>
      ))}
    </ul>
  );
}
