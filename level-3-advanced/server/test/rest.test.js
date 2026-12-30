import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import request from 'supertest';
import { loadApp } from './helpers.js';

const { app, createUser, Notification, sequelize, Task, User } = await loadApp('rest');
const { config } = await import('../src/config.js');
const { migrate } = await import('../src/migrate.js');
const { seedDemo } = await import('../src/demo.js');
const as = (user) => (method, url, body) => request(app)[method](`/api${url}`).set('Cookie', user.cookie).send(body);

let owner, member, outsider, admin;
beforeEach(async () => {
  await sequelize.truncate({ cascade: true, restartIdentity: true });
  owner = await createUser('owner');
  member = await createUser('member');
  outsider = await createUser('outsider');
  admin = await createUser('admin', 'admin');
  await as(owner)('post', '/projects', { name: 'Website' }).expect(201);
  await as(owner)('post', '/projects/1/members', { email: 'member@example.com' }).expect(204);
});
after(() => sequelize.close());

test('signup, login and logout use an HTTP-only cookie', async () => {
  const agent = request.agent(app);
  const values = { name: 'Abdi', email: 'abdi@example.com', password: 'correct-horse', role: 'admin' };
  const signup = await agent.post('/api/auth/signup').send(values).expect(201);
  assert.equal(signup.body.data.role, 'member');
  assert.match(signup.headers['set-cookie'][0], /HttpOnly; SameSite=Lax/);

  await agent.post('/api/auth/logout').expect(204);
  await agent.get('/api/auth/me').expect(401);
  await agent.post('/api/auth/login').send({ ...values, password: 'wrong-password' }).expect(401);
  await agent.post('/api/auth/login').send(values).expect(200);
  await agent.get('/api/auth/me').expect(200);
});

test('projects are visible only to members and admins', async () => {
  await request(app).get('/api/projects').expect(401);
  for (const [user, status, count] of [[owner, 200, 1], [member, 200, 1], [outsider, 404, 0], [admin, 200, 1]]) {
    await as(user)('get', '/projects/1').expect(status);
    await as(user)('get', '/projects/1/tasks').expect(status);
    await as(user)('get', '/projects/1/messages').expect(status);
    assert.equal((await as(user)('get', '/projects')).body.data.length, count);
  }
});

test('only the owner or an admin manages members and deletes the project', async () => {
  await as(member)('post', '/projects/1/members', { email: 'outsider@example.com' }).expect(403);
  await as(member)('delete', '/projects/1').expect(403);
  await as(owner)('post', '/projects/1/members', { email: 'member@example.com' }).expect(409);
  await as(owner)('delete', `/projects/1/members/${owner.id}`).expect(400);
  await as(admin)('delete', '/projects/1').expect(204);
  await as(owner)('get', '/projects/1').expect(404);
});

test('tasks can be created, updated and deleted with the right access', async () => {
  const { body } = await as(owner)('post', '/projects/1/tasks', { title: 'Design' }).expect(201);
  assert.equal(body.data.status, 'todo');

  await as(member)('patch', '/tasks/1', { status: 'in_progress' }).expect(200);
  await as(outsider)('patch', '/tasks/1', { status: 'done' }).expect(404);
  await as(owner)('patch', '/tasks/1', { status: 'unknown' }).expect(400);
  await as(owner)('patch', '/tasks/1', { projectId: 2 }).expect(400);
  await as(owner)('patch', '/tasks/1', { assigneeId: outsider.id }).expect(400);
  await as(member)('delete', '/tasks/1').expect(403);
  await as(owner)('delete', '/tasks/1').expect(204);
});

test('assigning a task notifies the assignee once', async () => {
  await as(owner)('post', '/projects/1/tasks', { title: 'Design', assigneeId: member.id }).expect(201);
  await as(owner)('patch', '/tasks/1', { title: 'New design' }).expect(200);

  const { body } = await as(member)('get', '/notifications').expect(200);
  assert.equal(body.data.unread, 2); // added to the project, then assigned
  assert.equal(body.data.items[0].text, 'owner assigned you "Design" in Website');

  await as(member)('post', '/notifications/read').expect(204);
  assert.equal(await Notification.count({ where: { read: false } }), 0);
});

test('removing a member unassigns their tasks', async () => {
  await as(owner)('post', '/projects/1/tasks', { title: 'Design', assigneeId: member.id }).expect(201);
  await as(owner)('delete', `/projects/1/members/${member.id}`).expect(204);
  await as(member)('get', '/projects/1').expect(404);
  assert.equal((await as(owner)('get', '/projects/1/tasks')).body.data[0].assigneeId, null);
});

test('only admins manage roles, and not their own', async () => {
  await as(owner)('get', '/users').expect(403);
  const { body } = await as(admin)('get', '/users').expect(200);
  assert.equal(body.data[0].passwordHash, undefined);
  await as(admin)('patch', `/users/${admin.id}/role`, { role: 'member' }).expect(400);
  await as(admin)('patch', `/users/${owner.id}/role`, { role: 'admin' }).expect(200);
  await as(owner)('get', '/users').expect(200);
});

test('demo accounts are listed only in demo mode, and can log in', async () => {
  assert.deepEqual((await request(app).get('/api/auth/demo').expect(200)).body.data, []);

  config.demoMode = true;
  try {
    await seedDemo();
    await seedDemo(); // running it again must not duplicate anything
    const { body } = await request(app).get('/api/auth/demo').expect(200);
    for (const { email, password } of body.data) {
      await request(app).post('/api/auth/login').send({ email, password }).expect(200);
    }
    assert.equal(await Task.count(), 13);
    assert.equal(await User.count({ where: { role: 'admin' } }), 1); // only the one from beforeEach

    const agent = request.agent(app);
    await agent.post('/api/auth/login').send(body.data[0]).expect(200);
    await agent.patch('/api/auth/me').send({ name: 'Changed' }).expect(403);
    await agent.post('/api/auth/password').send({ currentPassword: 'Demo12345', newPassword: 'locked-out' }).expect(403);
  } finally {
    config.demoMode = false;
  }
});

test('changing the password ends other sessions but keeps this one', async () => {
  const account = { name: 'Abdi', email: 'abdi@example.com', password: 'correct-horse' };
  const [here, elsewhere] = [request.agent(app), request.agent(app)];
  await here.post('/api/auth/signup').send(account).expect(201);
  await elsewhere.post('/api/auth/login').send(account).expect(200);

  await here.post('/api/auth/password').send({ currentPassword: 'wrong', newPassword: 'battery-staple' }).expect(400);
  await here.post('/api/auth/password').send({ currentPassword: 'correct-horse', newPassword: 'short' }).expect(400);
  await here.post('/api/auth/password').send({ currentPassword: 'correct-horse', newPassword: 'battery-staple' }).expect(204);

  await here.get('/api/auth/me').expect(200);
  await elsewhere.get('/api/auth/me').expect(401);
  await elsewhere.post('/api/auth/login').send(account).expect(401);
});

test('profile and project details can be edited by the right people', async () => {
  const { body } = await as(owner)('patch', '/auth/me', { name: ' New Name ', role: 'admin' }).expect(200);
  assert.deepEqual([body.data.name, body.data.role], ['New Name', 'member']);

  await as(member)('patch', '/projects/1', { name: 'Mine' }).expect(403);
  await as(owner)('patch', '/projects/1', { ownerId: member.id }).expect(400);
  assert.equal((await as(owner)('patch', '/projects/1', { name: 'Shop' }).expect(200)).body.data.name, 'Shop');
});

test('due dates are validated and completion time follows the status', async () => {
  await as(owner)('post', '/projects/1/tasks', { title: 'A', dueDate: '2026-02-30' }).expect(400);
  const created = await as(owner)('post', '/projects/1/tasks', { title: 'A', dueDate: '2026-02-28' }).expect(201);
  assert.deepEqual([created.body.data.dueDate, created.body.data.completedAt ?? null], ['2026-02-28', null]);

  const done = await as(owner)('patch', '/tasks/1', { status: 'done' }).expect(200);
  assert.ok(done.body.data.completedAt);
  const reopened = await as(owner)('patch', '/tasks/1', { status: 'todo', dueDate: null }).expect(200);
  assert.deepEqual([reopened.body.data.completedAt, reopened.body.data.dueDate], [null, null]);
});

test('migrate upgrades a database from the first version without losing data', async () => {
  await as(owner)('post', '/projects/1/tasks', { title: 'Old task', status: 'done' }).expect(201);
  await sequelize.query('ALTER TABLE tasks DROP COLUMN due_date, DROP COLUMN completed_at');
  await sequelize.query('ALTER TABLE users DROP COLUMN token_version');
  await sequelize.query('DROP TABLE activities');

  await migrate();
  await migrate(); // safe to repeat

  const task = await Task.findOne();
  assert.equal(task.title, 'Old task');
  assert.deepEqual(task.completedAt, task.updatedAt);
  await as(owner)('get', '/auth/me').expect(200);
});
