import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import request from 'supertest';
import { loadApp } from './helpers.js';

const { app, createUser, sequelize } = await loadApp('graphql');
let owner, outsider;

async function gql(user, query, variables) {
  const req = request(app).post('/api/graphql').send({ query, variables });
  return (user ? await req.set('Cookie', user.cookie) : await req).body;
}

before(async () => {
  owner = await createUser('owner');
  outsider = await createUser('outsider');
  const { data } = await gql(owner, 'mutation { createProject(name: "Website") { id name owner { name } } }');
  assert.deepEqual(data.createProject, { id: '1', name: 'Website', owner: { name: 'owner' } });
});
after(() => sequelize.close());

test('requires a logged-in user', async () => {
  const { errors } = await gql(null, '{ projects { id } }');
  assert.equal(errors[0].extensions.code, 'UNAUTHENTICATED');
});

test('creates, updates, reads and deletes tasks', async () => {
  const created = await gql(
    owner,
    'mutation ($input: TaskInput!) { createTask(projectId: 1, input: $input) { id status assignee { name } } }',
    { input: { title: 'Design', assigneeId: owner.id } },
  );
  const { id, ...task } = created.data.createTask;
  assert.deepEqual(task, { status: 'todo', assignee: { name: 'owner' } });

  const updated = await gql(owner, `mutation { updateTask(id: ${id}, changes: { status: in_progress }) { status } }`);
  assert.equal(updated.data.updateTask.status, 'in_progress');

  const { data } = await gql(owner, '{ project(id: 1) { taskCounts { todo in_progress done } } myTasks { title projectName } }');
  assert.deepEqual(data.project.taskCounts, { todo: 0, in_progress: 1, done: 0 });
  assert.deepEqual(data.myTasks, [{ title: 'Design', projectName: 'Website' }]);

  assert.equal((await gql(owner, `mutation { deleteTask(id: ${id}) }`)).data.deleteTask, true);
});

test('applies the same access and validation rules as REST', async () => {
  const hidden = await gql(outsider, '{ project(id: 1) { name } }');
  assert.equal(hidden.errors[0].extensions.code, 'NOT_FOUND');
  const invalid = await gql(owner, 'mutation { createProject(name: " ") { id } }');
  assert.equal(invalid.errors[0].extensions.code, 'BAD_USER_INPUT');
});

test('uses the same number of queries for 1 project as for 10', async () => {
  const query = '{ projects { owner { name } members { name } taskCounts { todo } tasks { assignee { name } } } }';
  async function countQueries() {
    let count = 0;
    sequelize.options.logging = () => { count += 1; };
    const { errors } = await gql(owner, query);
    sequelize.options.logging = false;
    assert.equal(errors, undefined);
    return count;
  }

  await gql(owner, `mutation { createTask(projectId: 1, input: { title: "A", assigneeId: ${owner.id} }) { id } }`);
  const forOne = await countQueries();
  for (let i = 0; i < 9; i += 1) {
    const { data } = await gql(owner, 'mutation { createProject(name: "Another") { id } }');
    await gql(owner, `mutation { createTask(projectId: ${data.createProject.id}, input: { title: "B", assigneeId: ${owner.id} }) { id } }`);
  }
  assert.equal(await countQueries(), forOne);
});
