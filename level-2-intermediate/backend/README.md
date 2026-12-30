# Level 2 · Tasks 2 and 3: Authentication and database

The product API from Level 1, now with PostgreSQL storage, user accounts and roles.

## Run it

Requires PostgreSQL. Run these from this folder:

```bash
npm install
cp .env.example .env     # then set the PostgreSQL password and JWT_SECRET
npm run db:setup         # creates the databases
npm run dev              # http://localhost:4100
```

Tables and indexes are created when the server starts. To create the first admin, sign up in the app and run
`npm run make-admin -- you@example.com`.

`npm test` runs against `TEST_DATABASE_URL` and **deletes everything in that database**.

## Demo accounts

Set `DEMO_MODE=true` in `.env` and restart. The login page then shows a demo button for each account:

- `abdi@example.com`, user
- `hana@example.com`, admin

The password for both is `Demo12345`. It is public, so keep demo mode off where real people have accounts.
Turning it off hides the buttons but does not delete accounts that were already created.

## Routes

| Method | Route | Access |
| --- | --- | --- |
| POST | `/api/auth/signup`, `/login`, `/logout` | Everyone |
| GET | `/api/auth/me` | Logged in |
| GET | `/api/auth/demo` | Everyone; empty unless demo mode is on |
| GET | `/api/products`, `/api/products/:id`, `/api/categories` | Everyone |
| POST | `/api/products` | Logged in |
| PATCH, DELETE | `/api/products/:id` | Owner or admin |
| GET | `/api/users` | Admin |
| PATCH | `/api/users/:id/role` | Admin |

`GET /api/products` accepts `search`, `category`, `page` and `limit` (up to 50).

## Authentication

- Passwords are hashed with bcrypt (12 rounds) and are never included in normal queries.
- The JWT is stored in an HTTP-only, SameSite cookie, so page scripts cannot read it.
- The user is loaded on every request, so role changes apply immediately.
- Signup and login are rate limited. A client cannot choose its own role.

## Database

- **Relationships:** a user has many products; a category has many products.
- **Indexes:** unique email and category name; products by category and date, by date, and by owner.
- **Optimisation:** category and owner are loaded with joins instead of extra queries, and lists are paginated.
- **Validation:** Zod checks each request, and the Sequelize models check again before saving.
