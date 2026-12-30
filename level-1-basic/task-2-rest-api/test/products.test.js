import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';

const lamp = { name: 'Desk Lamp', category: 'Furniture', price: 25, stock: 3 };
let api;

beforeEach(() => {
  api = request(createApp());
});

test('lists, searches and filters products', async () => {
  const all = await api.get('/api/products').expect(200);
  assert.equal(all.body.count, 4);

  const search = await api.get('/api/products?search=usb-c').expect(200);
  assert.deepEqual(search.body.data.map((p) => p.name), ['USB-C Hub', '27" 4K Monitor']);

  const category = await api.get('/api/products?category=furniture').expect(200);
  assert.deepEqual(category.body.data.map((p) => p.name), ['Laptop Stand']);
});

test('creates, reads, updates and deletes a product', async () => {
  const created = await api.post('/api/products').send(lamp).expect(201);
  const url = created.headers.location;
  assert.equal(created.body.data.description, '');

  const patched = await api.patch(url).send({ price: 20 }).expect(200);
  assert.equal(patched.body.data.price, 20);
  assert.equal(patched.body.data.name, 'Desk Lamp');

  const replaced = await api.put(url).send({ ...lamp, name: 'LED Lamp' }).expect(200);
  assert.equal(replaced.body.data.name, 'LED Lamp');
  assert.equal(replaced.body.data.price, 25);

  await api.delete(url).expect(204);
  await api.get(url).expect(404);
});

test('reports every invalid field', async () => {
  const { body } = await api.post('/api/products').send({ name: ' ', price: -1, stock: 1.5 }).expect(400);
  assert.deepEqual(Object.keys(body.error.details).sort(), ['category', 'name', 'price', 'stock']);
});

test('ignores unknown fields, including id', async () => {
  const { body } = await api.post('/api/products').send({ ...lamp, id: 1, admin: true }).expect(201);
  assert.equal(body.data.id, 5);
  assert.equal(body.data.admin, undefined);
  await api.patch('/api/products/1').send({ id: 9 }).expect(400);
});

test('returns proper errors for bad requests', async () => {
  await api.get('/api/products/abc').expect(400);
  await api.get('/api/products/999').expect(404);
  await api.get('/api/unknown').expect(404);
  await api.post('/api/products').expect(400);
  await api.post('/api/products').set('Content-Type', 'application/json').send('{"name":').expect(400);
});
