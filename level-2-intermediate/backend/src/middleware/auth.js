import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from '../http-error.js';
import { User } from '../models/index.js';

const COOKIE = 'token';
const cookieOptions = {
  httpOnly: true, // page scripts cannot read the token
  sameSite: 'lax', // other sites cannot send it with POST, PATCH or DELETE
  secure: config.isProduction,
};

export function startSession(res, user) {
  const token = jwt.sign({}, config.jwtSecret, { subject: String(user.id), expiresIn: config.sessionMs / 1000 });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: config.sessionMs });
}

export function endSession(res) {
  res.clearCookie(COOKIE, cookieOptions);
}

export async function requireAuth(req, res, next) {
  let payload;
  try {
    payload = jwt.verify(req.cookies[COOKIE], config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Please log in');
  }

  // Loading the user means a role change or a deleted account takes effect immediately.
  req.user = await User.findByPk(payload.sub);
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
