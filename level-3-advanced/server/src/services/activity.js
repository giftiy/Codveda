import { emitter } from '../emitter.js';
import { Activity, Membership } from '../models.js';

/** Records what someone did, for example "Abdi" + "completed" + "Design homepage". */
export async function logActivity(user, projectId, action, subject) {
  await Activity.create({ projectId, actorId: user.id, action, subject });
  const members = await Membership.findAll({ where: { projectId }, attributes: ['userId'] });
  for (const { userId } of members) emitter.toUser(userId, 'activity:new', { projectId });
}
