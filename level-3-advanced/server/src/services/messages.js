import { Op } from 'sequelize';
import { emitter } from '../emitter.js';
import { Message, User } from '../models.js';
import { messageSchema } from '../validation.js';
import { findProjectFor } from './projects.js';

const PAGE_SIZE = 50;

/** Returns one page, oldest first. Pass the first id you have as `before` to get older messages. */
export async function listMessages(user, projectId, before) {
  await findProjectFor(user.id, projectId);
  const rows = await Message.findAll({
    where: { projectId, ...(before && { id: { [Op.lt]: before } }) },
    include: { model: User, as: 'author', attributes: ['id', 'name'] },
    order: [['id', 'DESC']],
    limit: PAGE_SIZE + 1, // one extra row shows whether there are more
  });
  return { items: rows.slice(0, PAGE_SIZE).reverse(), hasMore: rows.length > PAGE_SIZE };
}

export async function createMessage(user, projectId, input) {
  const body = messageSchema.parse(input);
  await findProjectFor(user.id, projectId);
  const saved = await Message.create({ projectId, authorId: user.id, body });
  const message = { ...saved.toJSON(), author: { id: user.id, name: user.name } };
  emitter.toProject(projectId, 'message:new', message);
  return message;
}
