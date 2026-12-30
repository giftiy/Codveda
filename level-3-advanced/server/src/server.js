import { createServer } from 'node:http';
import { createApp } from './app.js';
import { config } from './config.js';
import { seedDemo } from './demo.js';
import { sequelize } from './models.js';
import { attachRealtime } from './realtime.js';

await sequelize.authenticate();
await sequelize.sync(); // creates missing tables and indexes; never drops data
if (config.demoMode) await seedDemo();

const server = createServer(await createApp());
const io = attachRealtime(server);

server.listen(config.port, () => console.log(`TeamBoard listening on http://localhost:${config.port}`));

// Hosting platforms send SIGTERM before replacing a running version.
process.on('SIGTERM', async () => {
  await io.close(); // also closes the HTTP server
  await sequelize.close();
});
