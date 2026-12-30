import { Router } from 'express';
import { listMessages } from '../services/messages.js';
import { addMember, createProject, deleteProject, getProjectDetails, listProjects, removeMember, updateProject } from '../services/projects.js';
import { createTask, deleteTask, listTasks, updateTask } from '../services/tasks.js';
import { idSchema } from '../validation.js';

export const projectRouter = Router();
const projectId = (req) => idSchema.parse(req.params.id);

projectRouter.get('/', async (req, res) => res.json({ data: await listProjects(req.user) }));

projectRouter.post('/', async (req, res) => {
  res.status(201).json({ data: await createProject(req.user, req.body) });
});

projectRouter.get('/:id', async (req, res) => {
  res.json({ data: await getProjectDetails(req.user, projectId(req)) });
});

projectRouter.patch('/:id', async (req, res) => {
  res.json({ data: await updateProject(req.user, projectId(req), req.body) });
});

projectRouter.delete('/:id', async (req, res) => {
  await deleteProject(req.user, projectId(req));
  res.status(204).end();
});

projectRouter.post('/:id/members', async (req, res) => {
  await addMember(req.user, projectId(req), req.body);
  res.status(204).end();
});

projectRouter.delete('/:id/members/:userId', async (req, res) => {
  await removeMember(req.user, projectId(req), idSchema.parse(req.params.userId));
  res.status(204).end();
});

projectRouter.get('/:id/tasks', async (req, res) => {
  res.json({ data: await listTasks(req.user, projectId(req)) });
});

projectRouter.post('/:id/tasks', async (req, res) => {
  res.status(201).json({ data: await createTask(req.user, projectId(req), req.body) });
});

projectRouter.get('/:id/messages', async (req, res) => {
  const before = idSchema.optional().parse(req.query.before);
  res.json({ data: await listMessages(req.user, projectId(req), before) });
});

export const taskRouter = Router();

taskRouter.patch('/:id', async (req, res) => {
  res.json({ data: await updateTask(req.user, idSchema.parse(req.params.id), req.body) });
});

taskRouter.delete('/:id', async (req, res) => {
  await deleteTask(req.user, idSchema.parse(req.params.id));
  res.status(204).end();
});
