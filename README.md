# node-template

A minimal Node.js web starter written in plain JavaScript (ES modules). No build step.

- **HTTP**: [Express 5](https://expressjs.com)
- **Views**: [EJS](https://ejs.co) templates in `src/views/`
- **Database**: PostgreSQL via [`pg`](https://node-postgres.com) (node-postgres)
- **Login**: [Passport](https://www.passportjs.org) (username + password via
  `passport-local`), [`express-session`](https://github.com/expressjs/session)
  with sessions stored in Postgres by
  [`connect-pg-simple`](https://github.com/voxpelli/node-connect-pg-simple),
  passwords hashed with [Argon2](https://github.com/ranisalt/node-argon2) (argon2id)
- **File paths**: Node's built-in `node:path` (nothing to install)

## Requirements

- Node.js 24.2 or newer (`node --version`)
- A PostgreSQL server (sessions and user accounts are stored there)

## Getting started

```bash
npm install              # install dependencies and dev tools
cp .env.example .env     # then set DATABASE_URL and SESSION_SECRET
npm run db:setup         # create the tables in db/schema.sql
npm run dev              # start on http://localhost:3000, restart on save
```

## Routes

| Route                | What it does                                           |
| -------------------- | ------------------------------------------------------ |
| `GET /`              | Renders `views/index.ejs`                              |
| `GET /hello/:name`   | Same page, greeting `:name` (shows route params)       |
| `GET /health`        | Runs `SELECT 1`; returns 200, or 503 if the DB is down |
| `GET/POST /register` | Sign-up form; creates a user and logs them in          |
| `GET/POST /login`    | Login form                                             |
| `POST /logout`       | Ends the session                                       |
| `GET /account`       | Logged-in users only; others are sent to `/login`      |

## Scripts

| Command            | What it does                                               |
| ------------------ | ---------------------------------------------------------- |
| `npm start`        | Run `src/app.js`                                           |
| `npm run dev`      | Run and restart automatically when you save a file         |
| `npm run db:setup` | Create the database tables (safe to re-run)                |
| `npm test`         | Run all `*.test.js` files with Node's built-in test runner |
| `npm run lint`     | Find likely bugs with Biome; check `.ejs` template syntax  |
| `npm run format`   | Auto-format JS/JSON with Biome and `.ejs` with Prettier    |
| `npm run check`    | Lint + format check + tests (run before committing)        |

## Project layout

```
src/
  app.js          entry point: Express app (routes, middleware, error pages)
                  and app.listen() to start the server
  app.test.js     route tests, using a fake db (no Postgres needed)
  auth.js         Passport setup, password hashing, requireLogin middleware
  db.js           Postgres connection pool (pg)
  views/          EJS templates; partials/ holds shared snippets
db/
  schema.sql      database tables (the session table is created automatically)
.env.example      template for environment variables (copy to .env)
biome.json        lint + format settings (JS, JSON)
.prettierrc.json  format settings for .ejs templates
scripts/
  db-setup.js     applies db/schema.sql (npm run db:setup)
  lint-ejs.js     syntax check for .ejs templates
```

## Things to know

- **The project uses ES modules** (`"type": "module"` in `package.json`), so use
  `import`/`export`, not `require`.
- **Relative imports need the file extension**: `import { query } from "./db.js";`
- **Adding a route**: add `app.get(...)`/`app.post(...)` in `src/app.js`, above the
  404 handler. Handlers can be `async`; if one throws, the error page is shown (500).
  Render a view with `res.render("name", data)`; JSON and form bodies are in `req.body`.
- **Querying Postgres**: `import { query } from "./db.js"` then
  `const { rows } = await query("SELECT * FROM users WHERE id = $1", [id]);`
  Always pass values as `$1, $2...` params, never by building the SQL string yourself.
- **In templates, `<%= %>` escapes HTML and `<%- %>` does not.** Use `<%- %>` only
  for `include(...)` or HTML you trust.
- **Protecting a route**: add `requireLogin` from `./auth.js`:
  `app.get("/settings", requireLogin, handler)`. The logged-in user is `req.user`
  in handlers and `locals.user` in templates (`undefined` when logged out).
- **In production**, set `NODE_ENV=production` so the session cookie is sent over
  HTTPS only. If a proxy or host handles HTTPS for you, also add
  `app.set("trust proxy", 1)` in `src/app.js`, or logins will silently fail.
- **CSRF**: the session cookie is `SameSite=Lax`, so browsers don't send it on
  form POSTs from other sites. Add CSRF tokens only if you need to support very
  old browsers or accept state-changing GET requests.
- **Secrets go in `.env`**, which git ignores. Put the variable names (without real values)
  in `.env.example` so others know what to set.
- **EJS templates are checked on save in VS Code.** Install the recommended
  extensions when prompted. Prettier formats `.ejs` files on save, and Run on Save
  runs `scripts/lint-ejs.js` on the saved file (errors show in the Output panel
  under "Run On Save"). Biome does not handle `.ejs` files.
