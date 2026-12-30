import { Router } from 'express';
import { listNotifications, markAllRead } from '../services/notifications.js';

export const notificationRouter = Router();

notificationRouter.get('/', async (req, res) => res.json({ data: await listNotifications(req.user) }));

notificationRouter.post('/read', async (req, res) => {
  await markAllRead(req.user);
  res.status(204).end();
});
