import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, graphql } from '../api.js';
import { FormModal } from '../components/FormModal.jsx';
import { PRIORITIES, STATUSES } from '../components/TaskBoard.jsx';
import { Button, ErrorMessage, Field, Loading } from '../components/ui.jsx';
import { useSocketEvent } from '../socket.jsx';

// One GraphQL request replaces separate REST calls for projects, counts, members and tasks.
const DASHBOARD_QUERY = `{
  projects {
    id name description
    owner { name }
    members { id }
    taskCounts { todo in_progress done }
  }
  myTasks { id title status priority projectId projectName }
}`;

export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await graphql(DASHBOARD_QUERY));
      setError(null);
    } catch (failure) {
      setError(failure);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  useSocketEvent('notification:new', load);

  async function createProject(values) {
    const { data: project } = await api('/projects', { method: 'POST', body: values });
    navigate(`/projects/${project.id}`);
  }

  return (
    <>
      <div className="page-header">
        <h1>Projects</h1>
        <Button variant="primary" onClick={() => setAdding(true)}>New project</Button>
      </div>
      <ErrorMessage error={error} onRetry={load} />
      {!data && !error && <Loading>Loading projects…</Loading>}

      {data && (
        <>
          {data.projects.length === 0 && (
            <p className="empty">No projects yet. Create one, or ask a project owner to add you by email.</p>
          )}
          <ul className="project-grid">
            {data.projects.map((project) => {
              const { todo, in_progress: active, done } = project.taskCounts;
              const total = todo + active + done;
              return (
                <li key={project.id} className="project-card">
                  <h2><Link to={`/projects/${project.id}`}>{project.name}</Link></h2>
                  <p>{project.description}</p>
                  <progress max={total || 1} value={done} aria-label={`${done} of ${total} tasks done`} />
                  <p className="meta">{total === 0 ? 'No tasks' : `${done} of ${total} tasks done`}</p>
                  <p className="meta">Owner: {project.owner.name} · {project.members.length} {project.members.length === 1 ? 'member' : 'members'}</p>
                </li>
              );
            })}
          </ul>

          <h2 className="section-title">My open tasks</h2>
          {data.myTasks.length === 0 ? <p className="meta">Nothing is assigned to you.</p> : (
            <ul className="my-tasks">
              {data.myTasks.map((task) => (
                <li key={task.id} className={`priority-${task.priority}`}>
                  <Link to={`/projects/${task.projectId}`}>{task.title}</Link>
                  <span className="meta">{task.projectName} · {STATUSES[task.status]} · {PRIORITIES[task.priority]} priority</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {adding && (
        <FormModal title="New project" submitLabel="Create project" onSubmit={createProject} onClose={() => setAdding(false)}>
          {(errors) => (
            <>
              <Field label="Name" name="name" maxLength={100} error={errors.name} />
              <Field label="Description" name="description" as="textarea" rows={3} maxLength={500} error={errors.description} />
            </>
          )}
        </FormModal>
      )}
    </>
  );
}
