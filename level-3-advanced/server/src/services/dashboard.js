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

  const perDay = (column) => select(
    `SELECT to_char(${column} AT TIME ZONE $timeZone, 'YYYY-MM-DD') AS date, COUNT(*)::int AS count
       FROM tasks
      WHERE project_id = ANY($ids) AND ${column} > now() - INTERVAL '15 days'
      GROUP BY 1`,
    { timeZone },
  );

  const [[totals], added, completed, workload, activity] = await Promise.all([
    select(
      `SELECT COUNT(*)::int AS "openTasks",
              COUNT(*) FILTER (WHERE due_date < $today)::int AS "overdue",
              COUNT(*) FILTER (WHERE due_date BETWEEN $today AND $weekEnd)::int AS "dueThisWeek"
         FROM tasks
        WHERE project_id = ANY($ids) AND status <> 'done'`,
      { today, weekEnd: addDays(today, 6) },
    ),
    perDay('created_at'),
    perDay('completed_at'),
    select(
      `SELECT assignee_id AS "userId", COUNT(*)::int AS "openTasks"
         FROM tasks
        WHERE project_id = ANY($ids) AND status <> 'done'
        GROUP BY assignee_id
        ORDER BY COUNT(*) DESC, assignee_id
        LIMIT 6`,
    ),
    Activity.findAll({ where: { projectId: ids }, order: [['id', 'DESC']], limit: 6 }),
  ]);

  // Days without changes are missing from the query results, so fill them with 0.
  const countOn = (rows, date) => rows.find((row) => row.date === date)?.count ?? 0;
  const days = Array.from({ length: DAYS }, (_, index) => {
    const date = addDays(today, index - DAYS + 1);
    return { date, added: countOn(added, date), completed: countOn(completed, date) };
  });

  return { ...totals, days, workload, activity };
}
