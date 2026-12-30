import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';
import { demoAccounts } from '../demo.js';
import { HttpError } from '../http-error.js';
import { endSession, requireAuth, startSession } from '../middleware/auth.js';
import { User } from '../models/index.js';
import { loginSchema, signupSchema } from '../validation.js';

const HASH_ROUNDS = 12;
// Compared against when the email is unknown, so both cases take the same time.
const dummyHash = bcrypt.hashSync('unused', HASH_ROUNDS);

const publicUser = ({ id, name, email, role }) => ({ id, name, email, role });

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.loginAttemptsPer15Min,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { message: 'Too many attempts. Try again in 15 minutes.' } },
});

export const authRouter = Router();

authRouter.post('/signup', limiter, async (req, res) => {
  const { name, email, password } = signupSchema.parse(req.body);
  if (await User.findOne({ where: { email } })) throw new HttpError(409, 'This email is already registered');

  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, HASH_ROUNDS) });
  startSession(res, user);
  res.status(201).json({ data: publicUser(user) });
});

authRouter.post('/login', limiter, async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await User.scope('withPassword').findOne({ where: { email } });
  const matches = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
  if (!user || !matches) throw new HttpError(401, 'Incorrect email or password');

  startSession(res, user);
  res.json({ data: publicUser(user) });
});

authRouter.post('/logout', (req, res) => {
  endSession(res);
  res.status(204).end();
});

authRouter.get('/demo', (req, res) => {
  res.json({ data: config.demoMode ? demoAccounts : [] });
});

authRouter.get('/me', requireAuth, (req, res) => res.json({ data: publicUser(req.user) }));
