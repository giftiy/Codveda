import pg from 'pg';

/** Gives each test file its own database, so the files can run at the same time. */
export async function loadApp(name) {
  if (!process.env.TEST_DATABASE_URL) throw new Error('Set TEST_DATABASE_URL to a test database');
  const url = new URL(process.env.TEST_DATABASE_URL);
  const database = `${url.pathname.slice(1)}_${name}`;

  url.pathname = '/postgres';
  const client = new pg.Client({ connectionString: url.href });
  await client.connect();
  const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [database]);
  if (!rowCount) await client.query(`CREATE DATABASE ${client.escapeIdentifier(database)}`);
  await client.end();

  url.pathname = `/${database}`;
  process.env.DATABASE_URL = url.href;
  process.env.JWT_SECRET = 'test-secret';
  process.env.DEMO_MODE = 'false';

  const { createApp } = await import('../src/app.js');
  const models = await import('../src/models.js');
  const { createToken } = await import('../src/middleware/auth.js');
  await models.sequelize.sync({ force: true });

  /** Creates a user directly and returns it with a valid session cookie. */
  async function createUser(userName, role = 'member') {
    const user = await models.User.create({ name: userName, email: `${userName}@example.com`, passwordHash: '-', role });
    return Object.assign(user, { cookie: `teamboard_token=${createToken(user)}` });
  }

  return { app: await createApp(), createUser, ...models };
}
