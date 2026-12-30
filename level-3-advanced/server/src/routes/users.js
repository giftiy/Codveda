import { Router } from 'express';
import { emitter } from '../emitter.js';
import { HttpError } from '../http-error.js';
import { requireRole } from '../middleware/auth.js';
import { User } from '../models.js';
import { idSchema, roleSchema } from '../validation.js';

export const userRouter = Router();
userRouter.use(requireRole('admin'));

userRouter.get('/', async (req, res) => {
  res.json({ data: await User.findAll({ order: [['id', 'ASC']] }) });
});

userRouter.patch('/:id/role', async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const { role } = roleSchema.parse(req.body);
  // Prevents the last admin from locking everyone out.
  if (id === req.user.id) throw new HttpError(400, 'You cannot change your own role');

  const user = await User.findByPk(id);
  if (!user) throw new HttpError(404, 'User not found');
  await user.update({ role });
  emitter.reconnectUser(id);
  res.json({ data: user });
});
