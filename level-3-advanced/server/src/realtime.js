import cookieParser from 'cookie-parser';
import { Server } from 'socket.io';
import { userFromCookies } from './middleware/auth.js';
import { findProjectFor } from './services/projects.js';
import { createMessage } from './services/messages.js';
import { emitter, projectRoom, userRoom } from './emitter.js';
import { idSchema } from './validation.js';

/** Wraps a socket handler so its result or error is always sent back to the client. */
function withReply(handler) {
  return async (payload, reply) => {
    if (typeof reply !== 'function') return;
    try {
      reply({ data: (await handler(payload ?? {})) ?? null });
    } catch (error) {
      const isExpected = error.status < 500 || error.name === 'ZodError';
      if (!isExpected) console.error(error);
      reply({ error: error.name === 'ZodError' ? 'Invalid message' : isExpected ? error.message : 'Internal server error' });
    }
  };
}

export function attachRealtime(httpServer) {
  const io = new Server(httpServer, { serveClient: false, maxHttpBufferSize: 16 * 1024 });
  emitter.io = io;

  io.engine.use(cookieParser());
  io.use(async (socket, next) => {
    try {
      socket.data.user = await userFromCookies(socket.request.cookies);
      next(socket.data.user ? undefined : new Error('Please log in'));
    } catch (error) {
      next(error);
    }
  });

  io.on('connection', (socket) => {
    const { user } = socket.data;
    socket.join(userRoom(user.id)); // every tab and device of this user

    socket.on('project:join', withReply(async ({ projectId }) => {
      const project = await findProjectFor(user.id, idSchema.parse(projectId));
      await socket.join(projectRoom(project.id));
    }));

    // The client controls the payload, so it may be missing or null.
    socket.on('project:leave', (payload) => socket.leave(projectRoom(payload?.projectId)));

    socket.on('message:send', withReply(({ projectId, body }) =>
      createMessage(user, idSchema.parse(projectId), body)));

    socket.on('typing', (payload) => {
      const projectId = payload?.projectId;
      const room = projectRoom(projectId);
      // Volatile events are dropped, not queued, when a connection is slow.
      if (socket.rooms.has(room)) socket.volatile.to(room).emit('typing', { projectId, id: user.id, name: user.name });
    });
  });

  return io;
}
