import { Op } from 'sequelize';
import { emitter } from '../emitter.js';
import { HttpError } from '../http-error.js';
import { Membership, Task } from '../models.js';
import { taskPatchSchema, taskSchema } from '../validation.js';
import { logActivity } from './activity.js';
import { notify } from './notifications.js';
import { findProjectFor } from './projects.js';

const STATUS_ACTIONS = { todo: 'reopened', in_progress: 'started', done: 'completed' };

async function findTaskFor(user, taskId) {
  const task = await Task.findByPk(taskId);
  if (!task) throw new HttpError(404, 'Task not found');
  const project = await findProjectFor(user.id, task.projectId);
  return { task, project };
}

async function assertAssignable(projectId, assigneeId) {
  if (assigneeId == null) return;
  const member = await Membership.findOne({ where: { projectId, userId: assigneeId } });
  if (!member) throw new HttpError(400, 'Validation failed', { assigneeId: 'must be a member of the project' });
}

async function announce(user, project, task, previousAssigneeId) {
  emitter.toProject(project.id, 'task:saved', task);
  const { assigneeId } = task;
  if (assigneeId && assigneeId !== previousAssigneeId && assigneeId !== user.id) {
    await notify(assigneeId, project.id, `${user.name} assigned you "${task.title}" in ${project.name}`);
  }
}

export async function listTasks(user, projectId) {
  await findProjectFor(user.id, projectId);
  return Task.findAll({ where: { projectId }, order: [['id', 'ASC']] });
}

export function listOpenTasksOf(user) {
  return Task.findAll({
    where: { assigneeId: user.id, status: { [Op.ne]: 'done' } },
    order: [['dueDate', 'ASC NULLS LAST'], ['priority', 'DESC'], ['id', 'ASC']],
    limit: 100,
  });
}

export async function createTask(user, projectId, input) {
  const fields = taskSchema.parse(input);
  const project = await findProjectFor(user.id, projectId);
  await assertAssignable(projectId, fields.assigneeId);

  const task = await Task.create({ assigneeId: null, ...fields, projectId, creatorId: user.id });
  await announce(user, project, task, null);
  await logActivity(user, projectId, 'added task', task.title);
  return task;
}

export async function updateTask(user, taskId, input) {
  const changes = taskPatchSchema.parse(input);
  const { task, project } = await findTaskFor(user, taskId);
  await assertAssignable(project.id, changes.assigneeId);

  const { assigneeId: previousAssigneeId, status: previousStatus } = task;
  await task.update(changes);
  await announce(user, project, task, previousAssigneeId);
  if (task.status !== previousStatus) await logActivity(user, project.id, STATUS_ACTIONS[task.status], task.title);
  return task;
}

export async function deleteTask(user, taskId) {
  const { task, project } = await findTaskFor(user, taskId);
  if (user.role !== 'admin' && ![task.creatorId, project.ownerId].includes(user.id)) {
    throw new HttpError(403, 'Only the task creator, project owner or an admin can delete this task');
  }
  await task.destroy();
  emitter.toProject(project.id, 'task:deleted', { id: task.id, projectId: project.id });
  await logActivity(user, project.id, 'deleted task', task.title);
}
