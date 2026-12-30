import { formatDay } from '../format.js';

const longDay = { weekday: 'long', day: 'numeric', month: 'long' };
const describe = (count) => `${count} ${count === 1 ? 'task' : 'tasks'}`;

/** Column chart of finished tasks per day. `days` is [{ date, count }], oldest first. */
export function CompletedChart({ days }) {
  // An even maximum keeps the middle grid line on a whole number.
  const max = Math.max(4, Math.ceil(Math.max(...days.map((day) => day.count)) / 2) * 2);

  return (
    <figure className="chart">
      <div className="plot">
        {[max, max / 2, 0].map((tick) => (
          <div key={tick} className="grid-line" style={{ bottom: `${(tick / max) * 100}%` }}><span>{tick}</span></div>
        ))}
        <ol>
          {days.map(({ date, count }, index) => (
            <li key={date} tabIndex={0} aria-label={`${formatDay(date, longDay)}: ${describe(count)}`}>
              <div className="bar" style={{ height: `${(count / max) * 100}%` }} />
              <div className="tooltip" style={{ bottom: `calc(${(count / max) * 100}% + 6px)` }} aria-hidden="true"><strong>{describe(count)}</strong>{formatDay(date, longDay)}</div>
              {(days.length - 1 - index) % 3 === 0 && <span className="day" aria-hidden="true">{formatDay(date)}</span>}
            </li>
          ))}
        </ol>
      </div>
      <details>
        <summary>Show as table</summary>
        <table>
          <thead><tr><th>Day</th><th>Tasks completed</th></tr></thead>
          <tbody>{days.map(({ date, count }) => <tr key={date}><td>{formatDay(date, longDay)}</td><td>{count}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
