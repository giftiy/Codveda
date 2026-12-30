import { QueryTypes } from 'sequelize';
import { HttpError } from '../http-error.js';
import { Activity, sequelize } from '../models.js';
import { listProjects } from './projects.js';

const DAYS = 14;

/** Today's date (YYYY-MM-DD) where the user is, so "overdue" is right in every time zone. */
function todayIn(timeZone) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date());
  } catch {
    throw new HttpError(400, 'Unknown time zone');
  }
}

function addDays(date, days) {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/** Totals for every project the user can see, calculated by the database. */
export async function getDashboard(user, timeZone) {
  const today = todayIn(timeZone);
  const ids = (await listProjects(user)).map((project) => project.id);
  const select = (sql, bind) => sequelize.query(sql, { bind: { ids, ...bind }, type: QueryTypes.SELECT });

  const [[totals], completed, activity] = await Promise.all([
    select(
      `SELECT COUNT(*)::int AS "openTasks",
              COUNT(*) FILTER (WHERE due_date < $today)::int AS "overdue",
              COUNT(*) FILTER (WHERE due_date BETWEEN $today AND $weekEnd)::int AS "dueThisWeek"
         FROM tasks
        WHERE project_id = ANY($ids) AND status <> 'done'`,
      { today, weekEnd: addDays(today, 6) },
    ),
    select(
      `SELECT to_char(completed_at AT TIME ZONE $timeZone, 'YYYY-MM-DD') AS date, COUNT(*)::int AS count
         FROM tasks
        WHERE project_id = ANY($ids) AND completed_at > now() - INTERVAL '15 days'
        GROUP BY 1`,
      { timeZone },
    ),
    Activity.findAll({ where: { projectId: ids }, order: [['id', 'DESC']], limit: 6 }),
  ]);

  // Days without completed tasks are missing from the query result, so fill them with 0.
  const counts = new Map(completed.map((row) => [row.date, row.count]));
  const completedPerDay = Array.from({ length: DAYS }, (_, index) => {
    const date = addDays(today, index - DAYS + 1);
    return { date, count: counts.get(date) ?? 0 };
  });

  return { ...totals, completedPerDay, activity };
}
