import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import request from 'supertest';
import { loadApp } from './helpers.js';

const { app, createUser, sequelize, Task } = await loadApp('graphql');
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

test('dashboard totals cover only the projects a user can see', async () => {
  const query = '{ dashboard(timeZone: "Africa/Addis_Ababa") { openTasks overdue dueThisWeek days { added completed } workload { user { name } openTasks } activity { action subject actor { name } projectName } } }';
  const { data: empty } = await gql(outsider, query);
  assert.deepEqual([empty.dashboard.openTasks, empty.dashboard.activity], [0, []]);

  const { data: created } = await gql(outsider, 'mutation { createProject(name: "Shop") { id } }');
  const projectId = Number(created.createProject.id);
  const inDays = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
  const add = (input) => gql(outsider, 'mutation ($id: ID!, $input: TaskInput!) { createTask(projectId: $id, input: $input) { id } }', { id: projectId, input });
  await add({ title: 'Late', dueDate: inDays(-3), assigneeId: outsider.id });
  await add({ title: 'Soon', dueDate: inDays(3), assigneeId: outsider.id });
  await add({ title: 'Later', dueDate: inDays(30) });
  await add({ title: 'Finished late', dueDate: inDays(-3), status: 'done' });
  await add({ title: 'Finished long ago', status: 'done' });
  await Task.update({ completedAt: new Date(Date.now() - 40 * 86_400_000) }, { where: { title: 'Finished long ago' } });

  const { data } = await gql(outsider, query);
  const { days, workload, activity, ...totals } = data.dashboard;
  assert.deepEqual(totals, { openTasks: 3, overdue: 1, dueThisWeek: 1 });
  assert.equal(days.length, 14);
  assert.deepEqual(days.at(-1), { added: 5, completed: 1 });
  assert.deepEqual(days[0], { added: 0, completed: 0 });
  assert.deepEqual(workload, [{ user: { name: 'outsider' }, openTasks: 2 }, { user: null, openTasks: 1 }]);
  assert.deepEqual(activity[0], { action: 'added task', subject: 'Finished long ago', actor: { name: 'outsider' }, projectName: 'Shop' });

  const invalid = await gql(outsider, '{ dashboard(timeZone: "Nowhere") { openTasks } }');
  assert.equal(invalid.errors[0].extensions.code, 'BAD_USER_INPUT');
});
