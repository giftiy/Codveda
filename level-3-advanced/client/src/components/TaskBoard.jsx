import { memo } from 'react';
import { Button } from './ui.jsx';

export const STATUSES = { todo: 'To do', in_progress: 'In progress', done: 'Done' };
export const PRIORITIES = { low: 'Low', medium: 'Medium', high: 'High' };

// memo: a live update to one task does not re-render the others.
const TaskCard = memo(function TaskCard({ task, assignee, onMove, onEdit }) {
  return (
    <li className={`task-card priority-${task.priority}`}>
      <h3>{task.title}</h3>
      {task.description && <p>{task.description}</p>}
      <p className="meta">{PRIORITIES[task.priority]} priority · {assignee ?? 'Unassigned'}</p>
      <div className="actions">
        <select aria-label={`Status of ${task.title}`} value={task.status} onChange={(event) => onMove(task, event.target.value)}>
          {Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <Button aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}>Edit</Button>
      </div>
    </li>
  );
});

export function TaskBoard({ tasks, members, onMove, onEdit }) {
  const names = new Map(members.map((member) => [member.id, member.name]));
  const grouped = Object.groupBy(tasks, (task) => task.status);

  return (
    <div className="board">
      {Object.entries(STATUSES).map(([status, label]) => {
        const items = grouped[status] ?? [];
        return (
          <section key={status} className="column" aria-label={label}>
            <h2>{label} <span className="count">{items.length}</span></h2>
            <ul>
              {items.map((task) => (
                <TaskCard key={task.id} task={task} assignee={names.get(task.assigneeId)} onMove={onMove} onEdit={onEdit} />
              ))}
            </ul>
            {items.length === 0 && <p className="meta">No tasks</p>}
          </section>
        );
      })}
    </div>
  );
}
