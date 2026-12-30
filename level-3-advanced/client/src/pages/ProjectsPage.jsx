import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { ProjectForm } from '../components/ProjectForm.jsx';
import { Button, ErrorMessage, Loading } from '../components/ui.jsx';
import { useSocketEvent } from '../socket.jsx';
import { useGraphql } from '../useGraphql.js';

const QUERY = `{
  projects { id name description owner { name } members { id } taskCounts { todo in_progress done } }
}`;

export default function ProjectsPage() {
  const navigate = useNavigate();
  const { data, error, reload } = useGraphql(QUERY);
  const [adding, setAdding] = useState(false);
  useSocketEvent('notification:new', reload); // for example, when someone adds you to a project

  async function createProject(values) {
    const { data: project } = await api('/projects', { method: 'POST', body: values });
    navigate(`/projects/${project.id}`);
  }

  return (
    <>
      <div className="page-header">
        <h1>Projects</h1>
        <Button variant="primary" onClick={() => setAdding(true)}><Plus size={18} aria-hidden="true" />New project</Button>
      </div>
      <ErrorMessage error={error} onRetry={reload} />
      {!data && !error && <Loading>Loading projects…</Loading>}
      {data?.projects.length === 0 && (
        <p className="empty">No projects yet. Create one, or ask a project owner to add you by email.</p>
      )}

      <ul className="project-grid">
        {data?.projects.map(({ id, name, description, owner, members, taskCounts }) => {
          const total = taskCounts.todo + taskCounts.in_progress + taskCounts.done;
          return (
            <li key={id} className="panel">
              <h2><Link to={`/projects/${id}`}>{name}</Link></h2>
              <p>{description}</p>
              <progress max={total || 1} value={taskCounts.done} aria-label={`${name} progress`} />
              <p className="meta">{total === 0 ? 'No tasks yet' : `${taskCounts.done} of ${total} tasks done`}</p>
              <p className="meta">Owner: {owner.name} · {members.length} {members.length === 1 ? 'member' : 'members'}</p>
            </li>
          );
        })}
      </ul>

      {adding && <ProjectForm onSubmit={createProject} onClose={() => setAdding(false)} />}
    </>
  );
}
