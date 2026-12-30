# Codveda Full-Stack Development Internship

[![CI](https://github.com/giftiy/Codveda/actions/workflows/ci.yml/badge.svg)](https://github.com/giftiy/Codveda/actions/workflows/ci.yml)

My work for the Codveda Technologies full-stack internship. It grows from a small REST API into a real-time application with accounts, roles and a database.

| Level | Task | Folder |
| --- | --- | --- |
| **1. Basic** | 1. Development environment | [task-1-environment-setup](level-1-basic/task-1-environment-setup) |
| | 2. REST API with Express | [task-2-rest-api](level-1-basic/task-2-rest-api) |
| | 3. Frontend with HTML, CSS and JavaScript | [task-3-frontend](level-1-basic/task-3-frontend) |
| **2. Intermediate** | 1. React frontend | [frontend](level-2-intermediate/frontend) |
| | 2. Authentication and authorization | [backend](level-2-intermediate/backend) |
| | 3. PostgreSQL integration | [backend](level-2-intermediate/backend) |
| **3. Advanced** | 1. Full-stack application (PERN) | [level-3-advanced](level-3-advanced) |
| | 2. WebSockets with Socket.io | [level-3-advanced](level-3-advanced) |
| | 3. GraphQL API with Apollo | [level-3-advanced](level-3-advanced) |

## The projects

- **Stockroom** (Levels 1 and 2) is a product catalogue. Level 1 is an Express API with a plain JavaScript page. Level 2 rebuilds it with React, PostgreSQL, JWT login and role-based access.
- **TeamBoard** (Level 3) is a team task manager with a landing page, a dashboard, live task boards, project chat and notifications.

![TeamBoard dashboard](level-3-advanced/docs/dashboard.png)

## Technology

Node.js, Express, PostgreSQL, Sequelize, React, Vite, Socket.io, Apollo GraphQL, Zod, JWT, bcrypt, Docker, GitHub Actions.

## Getting started

You need Node.js 22.18 or newer, and PostgreSQL for Levels 2 and 3. Each folder has a README with the commands to run it.

```bash
git clone https://github.com/giftiy/Codveda.git
cd Codveda
node level-1-basic/task-1-environment-setup/check-environment.mjs
```
