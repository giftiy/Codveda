import { emitter } from '../emitter.js';
import { HttpError } from '../http-error.js';
import { Membership, Project, sequelize, Task, User } from '../models.js';
import { memberSchema, projectPatchSchema, projectSchema } from '../validation.js';
import { logActivity } from './activity.js';
import { notify } from './notifications.js';

/**
 * Returns the project if the user is a member or an admin.
 * Others get a 404, so they cannot learn which projects exist.
 */
export async function findProjectFor(userId, projectId) {
  const [project, membership, user] = await Promise.all([
    Project.findByPk(projectId),
    Membership.findOne({ where: { projectId, userId } }),
    User.findByPk(userId),
  ]);
  if (!project || !(membership || user?.role === 'admin')) throw new HttpError(404, 'Project not found');
  return project;
}

function assertCanManage(user, project) {
  if (user.role !== 'admin' && project.ownerId !== user.id) {
    throw new HttpError(403, 'Only the project owner or an admin can do this');
  }
}

/** Admins see every project; everyone else sees projects they belong to. */
export async function listProjects(user) {
  const order = [['createdAt', 'DESC'], ['id', 'DESC']];
  if (user.role === 'admin') return Project.findAll({ order });
  return user.getProjects({ order, joinTableAttributes: [] });
}

export async function getProjectDetails(user, projectId) {
  const project = await findProjectFor(user.id, projectId);
  const members = await project.getMembers({
    attributes: ['id', 'name', 'email'],
    joinTableAttributes: [],
    order: [['name', 'ASC']],
  });
  return { ...project.toJSON(), members };
}

export async function createProject(user, input) {
  const fields = projectSchema.parse(input);
  const project = await sequelize.transaction(async (transaction) => {
    const created = await Project.create({ ...fields, ownerId: user.id }, { transaction });
    await Membership.create({ projectId: created.id, userId: user.id }, { transaction });
    return created;
  });
  await logActivity(user, project.id, 'created project', project.name);
  return project;
}

export async function updateProject(user, projectId, input) {
  const changes = projectPatchSchema.parse(input);
  const project = await findProjectFor(user.id, projectId);
  assertCanManage(user, project);
  await project.update(changes);
  emitter.toProject(projectId, 'project:changed', { projectId });
  return project;
}

export async function deleteProject(user, projectId) {
  const project = await findProjectFor(user.id, projectId);
  assertCanManage(user, project);
  await project.destroy();
  emitter.toProject(projectId, 'project:closed', { projectId });
}

export async function addMember(user, projectId, input) {
  const { email } = memberSchema.parse(input);
  const project = await findProjectFor(user.id, projectId);
  assertCanManage(user, project);

  const member = await User.findOne({ where: { email } });
  if (!member) throw new HttpError(404, 'No account uses this email');
  const [, created] = await Membership.findOrCreate({ where: { projectId, userId: member.id } });
  if (!created) throw new HttpError(409, 'This person is already a member');

  emitter.toProject(projectId, 'project:changed', { projectId });
  await logActivity(user, projectId, 'added member', member.name);
  if (member.id !== user.id) await notify(member.id, projectId, `${user.name} added you to ${project.name}`);
}

export async function removeMember(user, projectId, memberId) {
  const project = await findProjectFor(user.id, projectId);
  if (memberId !== user.id) assertCanManage(user, project); // anyone may leave
  if (memberId === project.ownerId) throw new HttpError(400, 'The owner cannot be removed');

  await sequelize.transaction(async (transaction) => {
    const removed = await Membership.destroy({ where: { projectId, userId: memberId }, transaction });
    if (!removed) throw new HttpError(404, 'Member not found');
    await Task.update({ assigneeId: null }, { where: { projectId, assigneeId: memberId }, transaction });
  });

  emitter.toUser(memberId, 'project:closed', { projectId });
  emitter.removeFromProject(memberId, projectId);
  emitter.toProject(projectId, 'project:changed', { projectId });
  const member = await User.findByPk(memberId);
  await logActivity(user, projectId, 'removed member', member.name);
}
