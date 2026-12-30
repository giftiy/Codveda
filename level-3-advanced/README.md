# Level 3: TeamBoard

A PERN application (PostgreSQL, Express, React, Node.js) for managing team projects, with a task board, live chat and notifications.

![TeamBoard dashboard with totals, a chart of completed tasks and recent activity](docs/dashboard.png)

It covers all three Level 3 tasks:

| Task | Where |
| --- | --- |
| 1. Full-stack application | [server](server) and [client](client) |
| 2. WebSockets | [server/src/realtime.js](server/src/realtime.js), [client/src/socket.jsx](client/src/socket.jsx) |
| 3. GraphQL API | [server/src/graphql.js](server/src/graphql.js), used by the dashboard |

## Features

- Animated landing page with a sample board visitors can try
- Sign up, log in and log out, with `member` and `admin` roles
- Dashboard with open, overdue and completed tasks, a line graph, a status donut, workload per person, project progress and recent activity
- Projects that only their members and admins can open
- Tasks with status, priority, assignee and due date, moved by drag and drop or a menu
- Task search and filters, and a personal task list grouped by due date
- Live changes for everyone viewing the project
- Project chat with message history and a typing indicator
- Personal notifications when you are assigned a task or added to a project
- Settings for name and password; changing the password logs out other devices
- Admin page for changing user roles

| Landing page | Login | Project board |
| --- | --- | --- |
| ![Landing page](docs/landing.png) | ![Login page](docs/login.png) | ![Project board with chat](docs/board.png) |

Animations are turned off for visitors whose system is set to reduce motion. Photos are from [Unsplash](https://unsplash.com).

## Run with Docker

```bash
cp .env.example .env          # then fill in both values
docker compose up --build     # http://localhost:4200
```

## Run for development

Requires PostgreSQL. In one terminal:

```bash
cd server
npm install
cp .env.example .env          # then set the PostgreSQL password and JWT_SECRET
npm run db:setup
npm run dev
```

In a second terminal:

```bash
cd client
npm install
npm run dev                   # http://localhost:5175
```

To create the first admin, sign up in the app, then run `npm run make-admin -- you@example.com` in `server`.

`npm test` in `server` creates its own databases, prefixed with the name in `TEST_DATABASE_URL`.

## Demo accounts

Set `DEMO_MODE=true` in `.env` and restart. The login page then shows a demo button for each account:

- `abdi@example.com`, project owner
- `sara@example.com`, team member

The password for both is `Demo12345`. It is public, so keep demo mode off where real people have accounts.
Turning it off hides the buttons but does not delete accounts that were already created.

## How it works

REST routes, GraphQL resolvers and socket handlers all call the same functions in `server/src/services`.
Access rules and validation therefore exist once and apply everywhere.

**Authentication.** Passwords are hashed with bcrypt. A JWT in an HTTP-only, SameSite cookie identifies the user in REST, GraphQL and the socket handshake.

**Upgrades.** The server runs [migrate.js](server/src/migrate.js) when it starts. It adds missing tables and columns and keeps existing data.

**Real-time.** Each user has a private room for notifications, and each project has a room for tasks and chat. Membership is checked before joining, and a removed member is taken out of the room immediately. Only the changed item is sent, typing events are throttled, and clients reload after a lost connection.

**Performance.** Queries have matching indexes, GraphQL uses DataLoader to avoid one query per project, pages load on demand, responses are compressed and static files are cached.

### GraphQL example

`POST /api/graphql`, with the session cookie from `POST /api/auth/login`:

```graphql
{
  projects {
    name
    taskCounts { todo in_progress done }
  }
  myTasks { title priority dueDate projectName }
  dashboard(timeZone: "Africa/Addis_Ababa") { openTasks overdue }
}
```

Mutations: `createProject`, `createTask`, `updateTask`, `deleteTask`.

## Deploy

One container serves both the frontend and the backend. [render.yaml](../render.yaml) describes the service and its database for [Render](https://render.com):

1. In Render, choose **New > Blueprint** and connect this repository.
2. Apply the blueprint. Render creates the database, generates `JWT_SECRET` and builds the Dockerfile.
