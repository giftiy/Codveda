import { Pencil, Plus, Trash2, UserPlus, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Avatar } from '../components/Avatar.jsx';
import { Chat } from '../components/Chat.jsx';
import { FormModal } from '../components/FormModal.jsx';
import { ProjectForm } from '../components/ProjectForm.jsx';
import { PRIORITIES, STATUSES, TaskBoard } from '../components/TaskBoard.jsx';
import { Button, ErrorMessage, Field, Loading } from '../components/ui.jsx';
import { animateUpdate } from '../motion.jsx';
import { useSocket, useSocketEvent } from '../socket.jsx';
import { useApi } from '../useApi.js';

/** Adds or replaces one task. An event older than the copy on screen is ignored. */
function saveTask(tasks, saved) {
  const existing = tasks.find((task) => task.id === saved.id);
  if (!existing) return [...tasks, saved].sort((a, b) => a.id - b.id);
  if (existing.updatedAt > saved.updatedAt) return tasks;
  return tasks.map((task) => (task.id === saved.id ? saved : task));
}

export default function ProjectPage() {
  const projectId = Number(useParams().id);
  const { user } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();
  const project = useApi(`/projects/${projectId}`);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState(null);
  const [form, setForm] = useState(null); // null, { type: 'member' }, { type: 'project' } or { type: 'task', task? }
  const [filters, setFilters] = useState({ search: '', assignee: '', priority: '' });

  const loadTasks = useCallback(async () => {
    try {
      setTasks((await api(`/projects/${projectId}/tasks`)).data);
    } catch (failure) {
      setError(failure);
    }
  }, [projectId]);

  // Join first, then load, so no change is missed in between. Runs again after a reconnect.
  useEffect(() => {
    if (!socket) return undefined;
    const join = () => socket.emit('project:join', { projectId }, loadTasks);
    if (socket.connected) join();
    socket.on('connect', join);
    return () => {
      socket.off('connect', join);
      socket.emit('project:leave', { projectId });
    };
  }, [socket, projectId, loadTasks]);

  useSocketEvent('task:saved', (task) => {
    if (task.projectId === projectId) animateUpdate(() => setTasks((current) => saveTask(current, task)));
  });
  useSocketEvent('task:deleted', ({ id }) => setTasks((current) => current.filter((task) => task.id !== id)));
  useSocketEvent('project:changed', () => { project.reload(); loadTasks(); });
  useSocketEvent('project:closed', (event) => { if (event.projectId === projectId) navigate('/projects'); });

  const run = useCallback(async (action) => {
    setError(null);
    try {
      await action();
    } catch (failure) {
      setError(failure);
    }
  }, []);

  const moveTask = useCallback((task, status) => run(async () => {
    const { data } = await api(`/tasks/${task.id}`, { method: 'PATCH', body: { status } });
    animateUpdate(() => setTasks((current) => saveTask(current, data)));
  }), [run]);

  const editTask = useCallback((task) => setForm({ type: 'task', task }), []);

  if (project.error) return <ErrorMessage error={project.error} onRetry={project.reload} />;
  if (!project.data) return <Loading>Loading project…</Loading>;

  const { name, description, ownerId, members } = project.data.data;
  const canManage = user.role === 'admin' || ownerId === user.id;
  const closeForm = () => setForm(null);

  const isFiltered = Object.values(filters).some(Boolean);
  const visibleTasks = tasks.filter((task) =>
    `${task.title} ${task.description}`.toLowerCase().includes(filters.search.trim().toLowerCase()) &&
    (!filters.priority || task.priority === filters.priority) &&
    (!filters.assignee || String(task.assigneeId ?? 'none') === filters.assignee));
  const filterField = (name) => ({
    value: filters[name],
    onChange: (event) => setFilters({ ...filters, [name]: event.target.value }),
  });

  async function submitTask(values) {
    const body = {
      ...values,
      assigneeId: values.assigneeId ? Number(values.assigneeId) : null,
      dueDate: values.dueDate || null,
    };
    const { data } = form.task
      ? await api(`/tasks/${form.task.id}`, { method: 'PATCH', body })
      : await api(`/projects/${projectId}/tasks`, { method: 'POST', body });
    setTasks((current) => saveTask(current, data));
  }

  function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    closeForm();
    run(async () => {
      await api(`/tasks/${task.id}`, { method: 'DELETE' });
      setTasks((current) => current.filter((item) => item.id !== task.id));
    });
  }

  function removeMember(member) {
    if (!window.confirm(`Remove ${member.name} from this project?`)) return;
    run(async () => {
      await api(`/projects/${projectId}/members/${member.id}`, { method: 'DELETE' });
      project.reload();
      loadTasks();
    });
  }

  function deleteProject() {
    if (!window.confirm(`Delete "${name}" with all its tasks and messages? This cannot be undone.`)) return;
    run(async () => {
      await api(`/projects/${projectId}`, { method: 'DELETE' });
      navigate('/projects');
    });
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{name}</h1>
          {description && <p className="meta">{description}</p>}
        </div>
        <div className="actions">
          {canManage && (
            <>
              <Button variant="danger" onClick={deleteProject}><Trash2 size={16} aria-hidden="true" />Delete</Button>
              <Button onClick={() => setForm({ type: 'project' })}><Pencil size={16} aria-hidden="true" />Edit project</Button>
            </>
          )}
          <Button variant="primary" onClick={() => setForm({ type: 'task' })}><Plus size={18} aria-hidden="true" />New task</Button>
        </div>
      </div>
      <ErrorMessage error={error} />

      <ul className="members" aria-label="Members">
        {members.map((member) => (
          <li key={member.id}>
            <Avatar name={member.name} />{member.name}{member.id === ownerId && ' (owner)'}
            {canManage && member.id !== ownerId && (
              <button type="button" aria-label={`Remove ${member.name}`} onClick={() => removeMember(member)}><X size={16} aria-hidden="true" /></button>
            )}
          </li>
        ))}
        {canManage && <li className="add"><Button onClick={() => setForm({ type: 'member' })}><UserPlus size={16} aria-hidden="true" />Add member</Button></li>}
      </ul>

      <div className="project-layout">
        <div>
          <div className="filters">
            <Field label="Search tasks" type="search" {...filterField('search')} />
            <Field label="Assignee" as="select" {...filterField('assignee')}>
              <option value="">Everyone</option>
              <option value="none">Unassigned</option>
              {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
            </Field>
            <Field label="Priority" as="select" {...filterField('priority')}>
              <option value="">All</option>
              {Object.entries(PRIORITIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Field>
          </div>
          <TaskBoard tasks={visibleTasks} members={members} emptyText={isFiltered ? 'No matching tasks' : 'No tasks'} onMove={moveTask} onEdit={editTask} />
        </div>
        <Chat key={projectId} projectId={projectId} />
      </div>

      {form?.type === 'project' && (
        <ProjectForm
          project={{ name, description }}
          onClose={closeForm}
          onSubmit={async (values) => {
            await api(`/projects/${projectId}`, { method: 'PATCH', body: values });
            project.reload();
          }}
        />
      )}

      {form?.type === 'member' && (
        <FormModal
          title="Add member"
          submitLabel="Add member"
          onClose={closeForm}
          onSubmit={async (values) => {
            await api(`/projects/${projectId}/members`, { method: 'POST', body: values });
            project.reload();
          }}
        >
          {(errors) => <Field label="Email of a registered user" name="email" type="email" error={errors.email} />}
        </FormModal>
      )}

      {form?.type === 'task' && (
        <FormModal title={form.task ? 'Edit task' : 'New task'} submitLabel="Save task" onSubmit={submitTask} onClose={closeForm}>
          {(errors) => (
            <>
              <Field label="Title" name="title" maxLength={150} defaultValue={form.task?.title} error={errors.title} />
              <Field label="Description" name="description" as="textarea" rows={3} maxLength={2000} defaultValue={form.task?.description} error={errors.description} />
              <div className="field-row">
                <Field label="Status" name="status" as="select" defaultValue={form.task?.status ?? 'todo'}>
                  {Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Field>
                <Field label="Priority" name="priority" as="select" defaultValue={form.task?.priority ?? 'medium'}>
                  {Object.entries(PRIORITIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Field>
              </div>
              <div className="field-row">
                <Field label="Assignee" name="assigneeId" as="select" defaultValue={form.task?.assigneeId ?? ''} error={errors.assigneeId}>
                  <option value="">Unassigned</option>
                  {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
                </Field>
                <Field label="Due date" name="dueDate" type="date" defaultValue={form.task?.dueDate} error={errors.dueDate} />
              </div>
              {form.task && (canManage || form.task.creatorId === user.id) && (
                <Button variant="danger" onClick={() => deleteTask(form.task)}>Delete task</Button>
              )}
            </>
          )}
        </FormModal>
      )}
    </>
  );
}
