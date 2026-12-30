// Lets services send live updates without depending on the Socket.io server.
// Calls do nothing until attachRealtime() sets `io`.
export const projectRoom = (id) => `project:${id}`;
export const userRoom = (id) => `user:${id}`;

export const emitter = {
  io: null,

  toProject(projectId, event, payload) {
    this.io?.to(projectRoom(projectId)).emit(event, payload);
  },

  toUser(userId, event, payload) {
    this.io?.to(userRoom(userId)).emit(event, payload);
  },

  /** Stops a removed member from receiving further project events. */
  removeFromProject(userId, projectId) {
    this.io?.in(userRoom(userId)).socketsLeave(projectRoom(projectId));
  },

  /** Clients reconnect automatically, which checks their access again. */
  reconnectUser(userId) {
    this.io?.in(userRoom(userId)).disconnectSockets();
  },
};
