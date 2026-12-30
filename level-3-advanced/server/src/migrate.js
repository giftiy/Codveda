import { sequelize } from './models.js';

/**
 * Brings the database up to date without losing data. Safe to run on every start.
 * sync() creates missing tables but never changes existing ones, so new columns are added here first.
 */
export async function migrate() {
  await sequelize.query(`
    ALTER TABLE IF EXISTS users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE IF EXISTS tasks ADD COLUMN IF NOT EXISTS due_date DATE;
    ALTER TABLE IF EXISTS tasks ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
  `);
  await sequelize.sync();
  // Tasks finished before completion dates were recorded: use their last change as the best estimate.
  await sequelize.query("UPDATE tasks SET completed_at = updated_at WHERE status = 'done' AND completed_at IS NULL");
}
