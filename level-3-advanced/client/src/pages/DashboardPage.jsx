import { CalendarDays, CircleCheckBig, ListTodo, TriangleAlert } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Avatar } from '../components/Avatar.jsx';
import { StatusDonut, TrendChart, WorkloadChart } from '../components/charts.jsx';
import { TaskList } from '../components/TaskList.jsx';
import { ErrorMessage, Loading } from '../components/ui.jsx';
import { formatDay, timeAgo, toDateString } from '../format.js';
import { CountUp } from '../motion.jsx';
import { useSocketEvent } from '../socket.jsx';
import { useGraphql } from '../useGraphql.js';

// One GraphQL request replaces separate REST calls for totals, tasks, projects and activity.
const QUERY = `query ($timeZone: String!) {
  dashboard(timeZone: $timeZone) {
    openTasks overdue dueThisWeek
    days { date added completed }
    workload { openTasks user { id name } }
    activity { id action subject projectId projectName createdAt actor { name } }
  }
  myTasks { id title status priority projectId projectName dueDate }
  projects { id name taskCounts { todo in_progress done } }
}`;
const variables = { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone };
const sum = (values) => values.reduce((total, value) => total + value, 0);

function Tile({ label, value, note, alert, Icon }) {
  return (
    <div className={alert ? 'tile alert' : 'tile'}>
      <dt>{label}<Icon size={20} aria-hidden="true" /></dt>
      <dd><CountUp value={value} /><span className="meta">{note}</span></dd>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, error, reload } = useGraphql(QUERY, variables);

  // Several changes in a row cause one reload.
  const timer = useRef(null);
  useSocketEvent('activity:new', () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(reload, 400);
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  if (error) return <ErrorMessage error={error} onRetry={reload} />;
  if (!data) return <Loading>Loading dashboard…</Loading>;

  const { dashboard, myTasks, projects } = data;
  const completed = dashboard.days.map((day) => day.completed);
  const countStatus = (status) => sum(projects.map((project) => project.taskCounts[status]));

  if (projects.length === 0) {
    return (
      <>
        <h1>Welcome, {user.name}</h1>
        <div className="empty">
          <p>You are not in a project yet. Create one, or ask a project owner to add {user.email}.</p>
          <Link className="button primary" to="/projects">Go to projects</Link>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Hello, {user.name}</h1>
          <p className="meta">{formatDay(toDateString(new Date()), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <Link className="button" to="/projects">All projects</Link>
      </div>

      <dl className="tiles">
        <Tile Icon={ListTodo} label="Open tasks" value={dashboard.openTasks} note={`in ${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`} />
        <Tile Icon={TriangleAlert} label="Overdue" value={dashboard.overdue} note={dashboard.overdue ? 'need attention' : 'all on time'} alert={dashboard.overdue > 0} />
        <Tile Icon={CalendarDays} label="Due in 7 days" value={dashboard.dueThisWeek} note="including today" />
        <Tile Icon={CircleCheckBig} label="Completed in 7 days" value={sum(completed.slice(7))} note={`${sum(completed.slice(0, 7))} in the 7 days before`} />
      </dl>

      <div className="dashboard-grid">
        <div>
          <section className="panel">
            <h2>Tasks added and completed, last 14 days</h2>
            <TrendChart days={dashboard.days} />
          </section>

          <section className="panel">
            <h2>My next tasks</h2>
            {myTasks.length === 0 ? <p className="meta">Nothing is assigned to you.</p> : <TaskList tasks={myTasks.slice(0, 5)} />}
            {myTasks.length > 5 && <Link to="/tasks">See all {myTasks.length} tasks</Link>}
          </section>

          <section className="panel">
            <h2>Project progress</h2>
            <ul className="progress-list">
              {projects.slice(0, 6).map(({ id, name, taskCounts }) => {
                const total = taskCounts.todo + taskCounts.in_progress + taskCounts.done;
                return (
                  <li key={id}>
                    <Link to={`/projects/${id}`}>{name}</Link>
                    <span className="meta">{taskCounts.done} of {total} done</span>
                    <progress max={total || 1} value={taskCounts.done} aria-label={`${name} progress`} />
                  </li>
                );
              })}
            </ul>
            {projects.length > 6 && <Link to="/projects">See all {projects.length} projects</Link>}
          </section>
        </div>

        <div>
          <section className="panel">
            <h2>Tasks by status</h2>
            <StatusDonut counts={{ todo: countStatus('todo'), in_progress: countStatus('in_progress'), done: countStatus('done') }} />
          </section>

          <section className="panel">
            <h2>Open tasks per person</h2>
            <WorkloadChart rows={dashboard.workload} />
          </section>

          <section className="panel">
            <h2>Recent activity</h2>
            {dashboard.activity.length === 0 && <p className="meta">Changes to your projects appear here.</p>}
            <ul className="activity">
              {dashboard.activity.map(({ id, actor, action, subject, projectId, projectName, createdAt }) => (
                <li key={id}>
                  <Avatar name={actor?.name ?? '?'} />
                  <div>
                    <strong>{actor?.name ?? 'Deleted user'}</strong> {action} <strong>{subject}</strong>
                    <p className="meta"><Link to={`/projects/${projectId}`}>{projectName}</Link> · {timeAgo(createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
