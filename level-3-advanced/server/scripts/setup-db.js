// Creates the database if it does not exist yet.
import pg from 'pg';

const url = new URL(process.env.DATABASE_URL);
const database = decodeURIComponent(url.pathname.slice(1));
url.pathname = '/postgres';

const client = new pg.Client({ connectionString: url.href });
await client.connect();
const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [database]);
if (rowCount === 0) await client.query(`CREATE DATABASE ${client.escapeIdentifier(database)}`);
await client.end();
console.log(`${database}: ${rowCount === 0 ? 'created' : 'already exists'}`);
