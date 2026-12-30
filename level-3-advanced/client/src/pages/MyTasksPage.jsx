import { TaskList } from '../components/TaskList.jsx';
import { ErrorMessage, Loading } from '../components/ui.jsx';
import { toDateString } from '../format.js';
import { useSocketEvent } from '../socket.jsx';
import { useGraphql } from '../useGraphql.js';

const QUERY = '{ myTasks { id title status priority projectId projectName dueDate } }';

function groupOf({ dueDate }, today, weekEnd) {
  if (!dueDate) return 'No due date';
  if (dueDate < today) return 'Overdue';
  if (dueDate === today) return 'Today';
  return dueDate <= weekEnd ? 'Next 7 days' : 'Later';
}

export default function MyTasksPage() {
  const { data, error, reload } = useGraphql(QUERY);
  useSocketEvent('activity:new', reload);

  if (error) return <ErrorMessage error={error} onRetry={reload} />;
  if (!data) return <Loading>Loading tasks…</Loading>;

  const today = new Date();
  const weekEnd = new Date(today);
  weekEnd.setDate(today.getDate() + 7);
  const groups = Object.groupBy(data.myTasks, (task) => groupOf(task, toDateString(today), toDateString(weekEnd)));

  return (
    <>
      <h1>My tasks</h1>
      {data.myTasks.length === 0 && <p className="empty">You have no open tasks. Tasks assigned to you appear here.</p>}
      {['Overdue', 'Today', 'Next 7 days', 'Later', 'No due date'].map((name) => groups[name] && (
        <section key={name} className="panel task-group">
          <h2>{name} <span className="count">{groups[name].length}</span></h2>
          <TaskList tasks={groups[name]} />
        </section>
      ))}
    </>
  );
}
