import { app } from './app.js';
import { config } from './config.js';
import { seedDemo } from './demo.js';
import { sequelize } from './models/index.js';

await sequelize.authenticate();
await sequelize.sync(); // creates missing tables and indexes; never drops data
if (config.demoMode) await seedDemo();

app.listen(config.port, (error) => {
  if (error) throw error;
  console.log(`API listening on http://localhost:${config.port}`);
});
