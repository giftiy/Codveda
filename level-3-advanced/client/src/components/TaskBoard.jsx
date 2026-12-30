import { memo, useState } from 'react';
import { Avatar } from './Avatar.jsx';
import { DueDate } from './DueDate.jsx';
import { Button } from './ui.jsx';

export const STATUSES = { todo: 'To do', in_progress: 'In progress', done: 'Done' };
export const PRIORITIES = { low: 'Low', medium: 'Medium', high: 'High' };

// memo: a live update to one task does not re-render the others.
const TaskCard = memo(function TaskCard({ task, assignee, onMove, onEdit }) {
  return (
    <li className="task-card" style={{ viewTransitionName: `task-${task.id}` }} draggable onDragStart={(event) => event.dataTransfer.setData('text/plain', String(task.id))}>
      <div className="task-top">
        <span className={`dot priority-${task.priority}`} />
        <span className="meta">{PRIORITIES[task.priority]} priority</span>
        <DueDate date={task.dueDate} status={task.status} />
      </div>
      <h3>{task.title}</h3>
      {task.description && <p>{task.description}</p>}
      <p className="assignee">{assignee ? <><Avatar name={assignee} />{assignee}</> : 'Unassigned'}</p>
      <div className="actions">
        {/* The same action as dragging, for keyboards and touch screens. */}
        <select aria-label={`Status of ${task.title}`} value={task.status} onChange={(event) => onMove(task, event.target.value)}>
          {Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <Button aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}>Edit</Button>
      </div>
    </li>
  );
});

export function TaskBoard({ tasks, members, emptyText = 'No tasks', onMove, onEdit }) {
  const [dropTarget, setDropTarget] = useState(null);
  const names = new Map(members.map((member) => [member.id, member.name]));
  const grouped = Object.groupBy(tasks, (task) => task.status);

  function handleDrop(event, status) {
    event.preventDefault();
    setDropTarget(null);
    const task = tasks.find(({ id }) => String(id) === event.dataTransfer.getData('text/plain'));
    if (task && task.status !== status) onMove(task, status);
  }

  return (
    <div className="board">
      {Object.entries(STATUSES).map(([status, label]) => {
        const items = grouped[status] ?? [];
        return (
          <section
            key={status}
            className={dropTarget === status ? 'column drop-target' : 'column'}
            aria-label={label}
            onDragOver={(event) => { event.preventDefault(); setDropTarget(status); }}
            onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDropTarget(null); }}
            onDrop={(event) => handleDrop(event, status)}
          >
            <h2>{label} <span className="count">{items.length}</span></h2>
            <ul>
              {items.map((task) => (
                <TaskCard key={task.id} task={task} assignee={names.get(task.assigneeId)} onMove={onMove} onEdit={onEdit} />
              ))}
            </ul>
            {items.length === 0 && <p className="meta">{emptyText}</p>}
          </section>
        );
      })}
    </div>
  );
}
