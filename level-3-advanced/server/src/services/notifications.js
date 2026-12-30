import { emitter } from '../emitter.js';
import { Notification } from '../models.js';

export async function notify(userId, projectId, text) {
  const notification = await Notification.create({ userId, projectId, text });
  emitter.toUser(userId, 'notification:new', notification);
}

export async function listNotifications(user) {
  const [items, unread] = await Promise.all([
    Notification.findAll({ where: { userId: user.id }, order: [['id', 'DESC']], limit: 20 }),
    Notification.count({ where: { userId: user.id, read: false } }),
  ]);
  return { items, unread };
}

export async function markAllRead(user) {
  await Notification.update({ read: true }, { where: { userId: user.id, read: false } });
}
