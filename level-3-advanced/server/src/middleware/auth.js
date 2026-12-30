import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from '../http-error.js';
import { User } from '../models.js';

const COOKIE = 'teamboard_token';
const cookieOptions = {
  httpOnly: true, // page scripts cannot read the token
  sameSite: 'lax', // other sites cannot send it with POST requests or open a socket with it
  secure: config.isProduction,
};

export function createToken(user) {
  return jwt.sign({ version: user.tokenVersion }, config.jwtSecret, { subject: String(user.id), expiresIn: config.sessionMs / 1000 });
}

export function startSession(res, user) {
  res.cookie(COOKIE, createToken(user), { ...cookieOptions, maxAge: config.sessionMs });
}

export function endSession(res) {
  res.clearCookie(COOKIE, cookieOptions);
}

/**
 * Returns the logged-in user or null. Shared by REST, GraphQL and Socket.io.
 * Loading the user each time means a role change takes effect immediately.
 */
export async function userFromCookies(cookies) {
  let payload;
  try {
    payload = jwt.verify(cookies?.[COOKIE], config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
  const user = await User.findByPk(payload.sub);
  return user && user.tokenVersion === (payload.version ?? 0) ? user : null;
}

export async function requireAuth(req, res, next) {
  req.user = await userFromCookies(req.cookies);
  if (!req.user) throw new HttpError(401, 'Please log in');
  next();
}

/** Use after requireAuth. */
export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) throw new HttpError(403, 'You do not have permission to do this');
    next();
  };
}
