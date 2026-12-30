import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import request from 'supertest';

if (!process.env.TEST_DATABASE_URL) throw new Error('Set TEST_DATABASE_URL to an empty test database');
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = 'test-secret';
process.env.LOGIN_ATTEMPTS = '1000';
process.env.DEMO_MODE = 'false';

const { app } = await import('../src/app.js');
const { config } = await import('../src/config.js');
const { seedDemo } = await import('../src/demo.js');
const { Product, sequelize, User } = await import('../src/models/index.js');

const lamp = { name: 'Desk Lamp', category: 'Furniture', price: 25.5, stock: 3 };
const password = 'correct-horse';

/** Signs up a user and returns an agent that keeps the session cookie. */
async function signUp(name, role) {
  const agent = request.agent(app);
  const { body } = await agent.post('/api/auth/signup').send({ name, email: `${name}@example.com`, password }).expect(201);
  if (role) await User.update({ role }, { where: { id: body.data.id } });
  return Object.assign(agent, { user: body.data });
}

before(() => sequelize.sync({ force: true }));
beforeEach(() => sequelize.truncate({ cascade: true, restartIdentity: true }));
after(() => sequelize.close());

test('signup hashes the password and sets an HTTP-only cookie', async () => {
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Abdi', email: 'Abdi@Example.com', password, role: 'admin' })
    .expect(201);

  assert.deepEqual(res.body.data, { id: 1, name: 'Abdi', email: 'abdi@example.com', role: 'user' });
  assert.match(res.headers['set-cookie'][0], /HttpOnly; SameSite=Lax/);

  const saved = await User.scope('withPassword').findByPk(1);
  assert.match(saved.passwordHash, /^\$2[aby]\$12\$/);
});

test('signup rejects duplicates and invalid data', async () => {
  await signUp('abdi');
  await request(app).post('/api/auth/signup').send({ name: 'x', email: 'ABDI@example.com', password }).expect(409);
  const { body } = await request(app).post('/api/auth/signup').send({ email: 'nope', password: 'short' }).expect(400);
  assert.deepEqual(Object.keys(body.error.details).sort(), ['email', 'name', 'password']);
});

test('login, session check and logout', async () => {
  await signUp('abdi');
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email: 'abdi@example.com', password: 'wrong-password' }).expect(401);
  await agent.post('/api/auth/login').send({ email: 'nobody@example.com', password }).expect(401);
  await agent.get('/api/auth/me').expect(401);

  await agent.post('/api/auth/login').send({ email: 'abdi@example.com', password }).expect(200);
  const { body } = await agent.get('/api/auth/me').expect(200);
  assert.equal(body.data.name, 'abdi');

  await agent.post('/api/auth/logout').expect(204);
  await agent.get('/api/auth/me').expect(401);
});

test('rejects a forged token', async () => {
  await request(app).get('/api/auth/me').set('Cookie', 'token=abc.def.ghi').expect(401);
});

test('product CRUD with category and owner relationships', async () => {
  const abdi = await signUp('abdi');
  const { body } = await abdi.post('/api/products').send(lamp).expect(201);
  assert.equal(body.data.price, 25.5);
  assert.equal(body.data.category.name, 'Furniture');
  assert.deepEqual(body.data.owner, { id: abdi.user.id, name: 'abdi' });

  const patched = await abdi.patch('/api/products/1').send({ category: 'Lighting', stock: 0 }).expect(200);
  assert.equal(patched.body.data.category.name, 'Lighting');
  assert.equal(patched.body.data.name, 'Desk Lamp');

  await abdi.delete('/api/products/1').expect(204);
  await request(app).get('/api/products/1').expect(404);
});

test('only the owner or an admin can change a product', async () => {
  const [owner, other, admin] = [await signUp('owner'), await signUp('other'), await signUp('boss', 'admin')];
  await owner.post('/api/products').send(lamp).expect(201);

  await request(app).post('/api/products').send(lamp).expect(401);
  await other.patch('/api/products/1').send({ price: 1 }).expect(403);
  await other.delete('/api/products/1').expect(403);
  await admin.patch('/api/products/1').send({ price: 1 }).expect(200);
});

test('user management is limited to admins', async () => {
  const [member, admin] = [await signUp('member'), await signUp('boss', 'admin')];
  await member.get('/api/users').expect(403);

  const { body } = await admin.get('/api/users').expect(200);
  assert.equal(body.data.length, 2);
  assert.equal(body.data[0].passwordHash, undefined);

  await admin.patch(`/api/users/${admin.user.id}/role`).send({ role: 'user' }).expect(400);
  await admin.patch(`/api/users/${member.user.id}/role`).send({ role: 'admin' }).expect(200);
  await member.get('/api/users').expect(200); // applies without a new login
});

test('lists products with search, category filter and pagination', async () => {
  const abdi = await signUp('abdi');
  for (const name of ['Lamp A', 'Lamp B', '100% Cotton']) {
    await abdi.post('/api/products').send({ ...lamp, name, category: name.startsWith('Lamp') ? 'Lighting' : 'Textile' });
  }
  const names = async (query) => (await request(app).get(`/api/products?${query}`).expect(200)).body.data.map((p) => p.name);

  assert.deepEqual(await names('search=lamp'), ['Lamp B', 'Lamp A']);
  assert.deepEqual(await names('search=%25'), ['100% Cotton']);
  assert.deepEqual(await names('category=Textile'), ['100% Cotton']);
  assert.deepEqual(await names('limit=1&page=2'), ['Lamp B']);
  await request(app).get('/api/products?limit=1000').expect(400);
});

test('validates before saving, and in the model as a second check', async () => {
  const abdi = await signUp('abdi');
  await abdi.post('/api/products').send({ ...lamp, price: '25' }).expect(400);
  await abdi.patch('/api/products/1').send({}).expect(400);
  await assert.rejects(Product.create({ name: 'x', price: -1, categoryId: 1, ownerId: 1 }), /Validation min/);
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
    assert.equal(await Product.count(), 4);
  } finally {
    config.demoMode = false;
  }
});
