import { ApolloServer } from '@apollo/server';
import { unwrapResolverError } from '@apollo/server/errors';
import { ApolloServerPluginLandingPageDisabled } from '@apollo/server/plugin/disabled';
import { expressMiddleware } from '@as-integrations/express5';
import DataLoader from 'dataloader';
import { GraphQLError } from 'graphql';
import { col, fn } from 'sequelize';
import { ZodError } from 'zod';
import { config } from './config.js';
import { HttpError } from './http-error.js';
import { userFromCookies } from './middleware/auth.js';
import { Membership, Project, Task, User } from './models.js';
import { getDashboard } from './services/dashboard.js';
import { createProject, findProjectFor, listProjects } from './services/projects.js';
import { createTask, deleteTask, listOpenTasksOf, updateTask } from './services/tasks.js';
import { idSchema } from './validation.js';

const typeDefs = `#graphql
  enum TaskStatus { todo in_progress done }
  enum TaskPriority { low medium high }

  type User { id: ID! name: String! }

  type TaskCounts { todo: Int! in_progress: Int! done: Int! }

  type Project {
    id: ID!
    name: String!
    description: String!
    owner: User!
    members: [User!]!
    tasks: [Task!]!
    taskCounts: TaskCounts!
  }

  type Task {
    id: ID!
    title: String!
    description: String!
    status: TaskStatus!
    priority: TaskPriority!
    projectId: ID!
    projectName: String!
    assignee: User
    "YYYY-MM-DD"
    dueDate: String
  }

  type DayCount { date: String! added: Int! completed: Int! }

  "user is null for unassigned tasks."
  type Workload { user: User openTasks: Int! }

  type Activity { id: ID! actor: User action: String! subject: String! projectId: ID! projectName: String! createdAt: String! }

  "Totals across every project the logged-in user can see."
  type Dashboard {
    openTasks: Int!
    overdue: Int!
    dueThisWeek: Int!
    "The last 14 days, oldest first."
    days: [DayCount!]!
    "Open tasks per person, busiest first."
    workload: [Workload!]!
    activity: [Activity!]!
  }

  input TaskInput {
    title: String!
    description: String
    status: TaskStatus
    priority: TaskPriority
    assigneeId: ID
    dueDate: String
  }

  input TaskChanges {
    title: String
    description: String
    status: TaskStatus
    priority: TaskPriority
    assigneeId: ID
    dueDate: String
  }

  type Query {
    me: User!
    projects: [Project!]!
    project(id: ID!): Project!
    "Unfinished tasks assigned to the logged-in user, earliest due date first."
    myTasks: [Task!]!
    "timeZone is an IANA name such as Africa/Addis_Ababa."
    dashboard(timeZone: String! = "UTC"): Dashboard!
  }

  type Mutation {
    createProject(name: String!, description: String): Project!
    createTask(projectId: ID!, input: TaskInput!): Task!
    updateTask(id: ID!, changes: TaskChanges!): Task!
    deleteTask(id: ID!): Boolean!
  }
`;

/**
 * Collects the ids needed while a request is resolved and loads them with one query per type,
 * instead of one query per project or task. Created per request so data is never shared between users.
 */
function createLoaders() {
  const byId = (model) => new DataLoader(async (ids) => {
    const rows = await model.findAll({ where: { id: ids } });
    const found = new Map(rows.map((row) => [row.id, row]));
    return ids.map((id) => found.get(id) ?? null);
  });

  const users = byId(User);

  return {
    users,
    projects: byId(Project),

    members: new DataLoader(async (projectIds) => {
      const rows = await Membership.findAll({ where: { projectId: projectIds }, order: [['userId', 'ASC']] });
      const grouped = Map.groupBy(rows, (row) => row.projectId);
      return Promise.all(projectIds.map((id) => users.loadMany((grouped.get(id) ?? []).map((row) => row.userId))));
    }),

    tasks: new DataLoader(async (projectIds) => {
      const rows = await Task.findAll({ where: { projectId: projectIds }, order: [['id', 'ASC']] });
      const grouped = Map.groupBy(rows, (row) => row.projectId);
      return projectIds.map((id) => grouped.get(id) ?? []);
    }),

    taskCounts: new DataLoader(async (projectIds) => {
      const rows = await Task.findAll({
        attributes: ['projectId', 'status', [fn('COUNT', col('id')), 'total']],
        where: { projectId: projectIds },
        group: ['projectId', 'status'],
        raw: true,
      });
      const counts = new Map(projectIds.map((id) => [id, { todo: 0, in_progress: 0, done: 0 }]));
      for (const row of rows) counts.get(row.projectId)[row.status] = Number(row.total);
      return projectIds.map((id) => counts.get(id));
    }),
  };
}

const resolvers = {
  Query: {
    me: (_, args, { user }) => user,
    projects: (_, args, { user }) => listProjects(user),
    project: (_, { id }, { user }) => findProjectFor(user.id, idSchema.parse(id)),
    myTasks: (_, args, { user }) => listOpenTasksOf(user),
    dashboard: (_, { timeZone }, { user }) => getDashboard(user, timeZone),
  },
  Mutation: {
    createProject: (_, input, { user }) => createProject(user, input),
    createTask: (_, { projectId, input }, { user }) => createTask(user, idSchema.parse(projectId), input),
    updateTask: (_, { id, changes }, { user }) => updateTask(user, idSchema.parse(id), changes),
    deleteTask: async (_, { id }, { user }) => {
      await deleteTask(user, idSchema.parse(id));
      return true;
    },
  },
  Project: {
    owner: (project, _, { loaders }) => loaders.users.load(project.ownerId),
    members: (project, _, { loaders }) => loaders.members.load(project.id),
    tasks: (project, _, { loaders }) => loaders.tasks.load(project.id),
    taskCounts: (project, _, { loaders }) => loaders.taskCounts.load(project.id),
  },
  Task: {
    assignee: (task, _, { loaders }) => (task.assigneeId ? loaders.users.load(task.assigneeId) : null),
    projectName: async (task, _, { loaders }) => (await loaders.projects.load(task.projectId)).name,
  },
  Workload: {
    user: (row, _, { loaders }) => (row.userId ? loaders.users.load(row.userId) : null),
  },
  Activity: {
    actor: (item, _, { loaders }) => (item.actorId ? loaders.users.load(item.actorId) : null),
    projectName: async (item, _, { loaders }) => (await loaders.projects.load(item.projectId)).name,
    createdAt: (item) => item.createdAt.toISOString(),
  },
};

const codes = { 400: 'BAD_USER_INPUT', 401: 'UNAUTHENTICATED', 403: 'FORBIDDEN', 404: 'NOT_FOUND', 409: 'CONFLICT' };

function formatError(formatted, wrapped) {
  const error = unwrapResolverError(wrapped);
  if (error instanceof ZodError) {
    const message = error.issues.map((issue) => `${issue.path.join('.')} ${issue.message}`.trim()).join('; ');
    return { message, path: formatted.path, extensions: { code: 'BAD_USER_INPUT' } };
  }
  if (error instanceof HttpError) {
    return { message: error.message, path: formatted.path, extensions: { code: codes[error.status] } };
  }
  if (formatted.extensions?.code === 'INTERNAL_SERVER_ERROR') {
    console.error(error);
    return { message: 'Internal server error', extensions: { code: 'INTERNAL_SERVER_ERROR' } };
  }
  return formatted; // syntax and validation errors from GraphQL itself
}

export async function createGraphqlMiddleware() {
  const server = new ApolloServer({
    typeDefs,
    resolvers,
    formatError,
    introspection: !config.isProduction,
    includeStacktraceInErrorResponses: false,
    plugins: [ApolloServerPluginLandingPageDisabled()],
  });
  await server.start();

  return expressMiddleware(server, {
    // Every operation needs a user, so authentication is checked once here.
    context: async ({ req }) => {
      const user = await userFromCookies(req.cookies);
      if (!user) {
        throw new GraphQLError('Please log in', { extensions: { code: 'UNAUTHENTICATED', http: { status: 401 } } });
      }
      return { user, loaders: createLoaders() };
    },
  });
}
