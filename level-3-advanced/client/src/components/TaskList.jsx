import { Link } from 'react-router-dom';
import { DueDate } from './DueDate.jsx';
import { PRIORITIES, STATUSES } from './TaskBoard.jsx';

/** Compact list of tasks from different projects. */
export function TaskList({ tasks }) {
  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <li key={task.id}>
          <span className={`dot priority-${task.priority}`} title={`${PRIORITIES[task.priority]} priority`} />
          <div>
            <Link to={`/projects/${task.projectId}`}>{task.title}</Link>
            <p className="meta">{task.projectName} · {STATUSES[task.status]} · {PRIORITIES[task.priority]} priority</p>
          </div>
          <DueDate date={task.dueDate} status={task.status} />
        </li>
      ))}
    </ul>
  );
}
