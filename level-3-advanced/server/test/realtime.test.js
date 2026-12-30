import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { io as connectClient } from 'socket.io-client';
import request from 'supertest';
import { loadApp } from './helpers.js';

const { app, createUser, sequelize } = await loadApp('realtime');
const { attachRealtime } = await import('../src/realtime.js');

const server = createServer(app);
const io = attachRealtime(server);
const clients = [];
let owner, member, outsider;

function connect(user) {
  const client = connectClient(`http://localhost:${server.address().port}`, {
    extraHeaders: user ? { Cookie: user.cookie } : {},
    forceNew: true,
    reconnection: false,
  });
  clients.push(client);
  return client;
}

const post = (user, url, body) => request(app).post(`/api${url}`).set('Cookie', user.cookie).send(body);
/** Resolves with the next payload, or fails instead of hanging if none arrives. */
const next = async (client, event) => (await once(client, event, { signal: AbortSignal.timeout(3000) }))[0];

before(async () => {
  server.listen(0);
  await once(server, 'listening');
  [owner, member, outsider] = [await createUser('owner'), await createUser('member'), await createUser('outsider')];
  await post(owner, '/projects', { name: 'Website' }).expect(201);
  await post(owner, '/projects/1/members', { email: 'member@example.com' }).expect(204);
});
after(async () => {
  clients.forEach((client) => client.disconnect());
  await io.close();
  await sequelize.close();
});

test('refuses a connection without a session', async () => {
  const error = await next(connect(null), 'connect_error');
  assert.equal(error.message, 'Please log in');
});

test('delivers chat messages to members and blocks outsiders', async () => {
  const [a, b, c] = [connect(owner), connect(member), connect(outsider)];
  assert.deepEqual(await a.emitWithAck('project:join', { projectId: 1 }), { data: null });
  await b.emitWithAck('project:join', { projectId: 1 });
  assert.equal((await c.emitWithAck('project:join', { projectId: 1 })).error, 'Project not found');
  assert.equal((await c.emitWithAck('message:send', { projectId: 1, body: 'hi' })).error, 'Project not found');

  const received = next(b, 'message:new');
  const sent = await a.emitWithAck('message:send', { projectId: 1, body: ' Hello ' });
  assert.equal(sent.data.body, 'Hello');
  assert.deepEqual((await received).author, { id: owner.id, name: 'owner' });
  assert.equal((await a.emitWithAck('message:send', { projectId: 1, body: '' })).error, 'Invalid message');

  for (const event of ['typing', 'project:leave']) c.emit(event, null); // must not crash the server
  const typing = next(b, 'typing');
  a.emit('typing', { projectId: 1 });
  assert.equal((await typing).name, 'owner');
});

test('sends task updates to the project and notifications only to the assignee', async () => {
  const [a, b] = [connect(owner), connect(member)];
  await a.emitWithAck('project:join', { projectId: 1 });
  await b.emitWithAck('project:join', { projectId: 1 });
  a.on('notification:new', () => assert.fail('the owner must not be notified'));

  const [task, notification] = [next(a, 'task:saved'), next(b, 'notification:new')];
  await post(owner, '/projects/1/tasks', { title: 'Design', assigneeId: member.id }).expect(201);
  assert.equal((await task).title, 'Design');
  assert.match((await notification).text, /assigned you "Design"/);
});

test('a removed member stops receiving project events', async () => {
  const [a, b] = [connect(owner), connect(member)];
  await a.emitWithAck('project:join', { projectId: 1 });
  await b.emitWithAck('project:join', { projectId: 1 });

  const closed = next(b, 'project:closed');
  await request(app).delete(`/api/projects/1/members/${member.id}`).set('Cookie', owner.cookie).expect(204);
  await closed;

  let leaked = false;
  b.on('message:new', () => { leaked = true; });
  await a.emitWithAck('message:send', { projectId: 1, body: 'private' });
  await b.emitWithAck('project:join', { projectId: 1 }); // round trip: earlier events would have arrived
  assert.equal(leaked, false);
});
