# Ring Twice

A members-only message board. Anyone can read the messages, but only club
members can see who wrote them and when.

- **Visitors** see every message, with the author hidden.
- **Registered users** can post messages, and can join the club by entering the
  secret passcode.
- **Members** see each message's author and date.
- **Admins** are members who can also delete messages.

Built with plain JavaScript (ES modules), no build step:

- **HTTP**: [Express 5](https://expressjs.com)
- **Views**: [EJS](https://ejs.co) templates in `src/views/`
- **Database**: PostgreSQL via [`pg`](https://node-postgres.com) (node-postgres)
- **Login**: [Passport](https://www.passportjs.org) (username + password via
  `passport-local`), [`express-session`](https://github.com/expressjs/session)
  with sessions stored in Postgres by
  [`connect-pg-simple`](https://github.com/voxpelli/node-connect-pg-simple),
  passwords hashed with [Argon2](https://github.com/ranisalt/node-argon2) (argon2id)

## Requirements

- Node.js 24.2 or newer (`node --version`)
- A PostgreSQL database

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root (git ignores it):

   ```bash
   DATABASE_URL=postgresql://user:password@localhost:5432/members_only
   SESSION_SECRET=any-long-random-string
   MEMBER_PASSCODE=the-secret-passcode-to-join-the-club
   ```

   | Variable          | What it is                                                                                       |
   | ----------------- | ------------------------------------------------------------------------------------------------ |
   | `DATABASE_URL`    | Postgres connection string                                                                       |
   | `SESSION_SECRET`  | Signs the session cookie. Generate one with `node -e "console.log(crypto.randomBytes(32).toString('hex'))"` |
   | `MEMBER_PASSCODE` | The passcode users enter on `/join` to become members. If unset, nobody can join                 |
   | `NODE_ENV`        | Set to `production` when deployed, so the session cookie is only sent over HTTPS                 |
   | `PORT`            | Port to listen on (default `3000`)                                                               |

3. Create the tables, optionally add fake data, and start the server:

   ```bash
   npm run db:setup         # create the tables in db/schema.sql
   npm run db:populate      # optional: 50 fake users and 500 messages
   npm run dev              # http://localhost:3000, restarts on save
   ```

   Every fake user's password is `password123`, and the script prints an admin
   username you can log in with.

### Making someone an admin

There is no page for this. Set the flag in the database:

```sql
UPDATE users SET is_member = true, is_admin = true WHERE username = 'their-username';
```

## Routes

| Route                       | What it does                                                  |
| --------------------------- | ------------------------------------------------------------- |
| `GET /`                     | Message board. Authors are shown only to members              |
| `GET/POST /register`        | Sign-up form. Creates the user and logs them in               |
| `GET/POST /login`           | Login form                                                    |
| `POST /logout`              | Ends the session                                              |
| `GET/POST /join`            | Passcode form to become a member (logged-in users only)       |
| `GET/POST /messages/new`    | Form to post a new message                                    |
| `POST /messages/:id/delete` | Deletes a message (admins only)                               |

## Scripts

| Command               | What it does                                                  |
| --------------------- | ------------------------------------------------------------- |
| `npm start`           | Run `src/app.js`                                              |
| `npm run dev`         | Run and restart automatically when you save a file            |
| `npm run db:setup`    | Create the database tables (safe to re-run)                   |
| `npm run db:populate` | Add fake users and messages (see the options below)           |
| `npm test`            | Run all `*.test.js` files with Node's built-in test runner    |
| `npm run lint`        | Find likely bugs with Biome; check `.ejs` template syntax     |
| `npm run format`      | Auto-format JS/JSON with Biome and `.ejs` with Prettier       |
| `npm run check`       | Lint + format check + tests (run before committing)           |

`db:populate` options:

```bash
npm run db:populate -- --users 200 --messages 5000   # more data
npm run db:populate -- --days 30                     # spread over the last 30 days
npm run db:populate -- --reset                       # delete the fake users, then add them again
```

The fake data is the same on every run, so running it twice adds nothing the
second time.

## Project layout

```
src/
  app.js              entry point: Express setup, sessions, routers, 404 page
  passport-config.js  login strategy and session (de)serialization
  routes/             one router per feature (authentication, home, join, messages)
  controllers/        request handlers: validate input, call db/, render views
  db/                 SQL queries; pool.js holds the Postgres connection pool
  views/              EJS templates; partials/ holds shared snippets
  public/             static files (CSS)
db/
  schema.sql          tables: users, messages, session
scripts/
  db-setup.js         applies db/schema.sql (npm run db:setup)
  populatedb.js       fake data (npm run db:populate)
  lint-ejs.js         syntax check for .ejs templates
biome.json            lint + format settings (JS, JSON)
.prettierrc.json      format settings for .ejs templates
```

## Deploying (Neon + Render)

1. **Database**: create a project on [Neon](https://neon.tech), in a region
   close to your Render region. Copy the **direct** connection string (host
   without `-pooler`) and create the tables from your machine:

   ```bash
   DATABASE_URL='<direct connection string>' npm run db:setup
   ```

   A variable set on the command line takes precedence over `.env`. **Keep the
   quotes**: Neon's connection string contains `&`, and without quotes the shell
   cuts the command there, so the script silently runs against the database in
   `.env` instead. To check that it worked, run
   `psql '<direct connection string>' -c '\dt'`: it should list `messages`,
   `session` and `users`.

   To add the fake data too, run `npm run db:populate` the same way. Every fake
   user's password is `password123`, which anyone reading this repository knows,
   so afterwards take admin rights away from the fake users in Neon's SQL Editor:

   ```sql
   UPDATE users SET is_admin = false WHERE username <> 'your-username';
   ```

   To remove the fake data later, run this in the SQL Editor. The fake users
   all share one password hash, while every real user's hash is unique, so only
   fake users (and their messages) are deleted:

   ```sql
   DELETE FROM users WHERE password_hash IN
     (SELECT password_hash FROM users GROUP BY password_hash HAVING count(*) > 1);
   ```

   (`db:populate --reset` won't do this: it deletes the fake users and then
   adds them again.)

2. **App**: on [Render](https://render.com), create a **Web Service** from this
   repository:
   - Build command: `npm ci`
   - Start command: `npm start`
   - Environment variables: `DATABASE_URL` (Neon's **pooled** connection string),
     `SESSION_SECRET`, `MEMBER_PASSCODE` and `NODE_ENV=production`

   Render sets `PORT` itself. The app already trusts Render's HTTPS proxy
   (`app.set("trust proxy", 1)`), which secure cookies need.

On free plans, Render stops the service after about 15 minutes without traffic
and Neon suspends the database after 5 idle minutes, so the first request after
a quiet period can take 30 seconds or more.

## Things to know

- **The project uses ES modules** (`"type": "module"` in `package.json`), so use
  `import`/`export`, not `require`. Relative imports need the file extension:
  `import { pool } from "./pool.js";`
- **Adding a page**: add a handler in `src/controllers/`, wire it up in a router in
  `src/routes/`, and mount new routers in `src/app.js` above the 404 handler.
  Handlers can be `async`; Express 5 passes thrown errors to its error handler.
- **Querying Postgres**: put queries in `src/db/` and use
  `const { rows } = await pool.query("SELECT ... WHERE id = $1", [id]);`
  Always pass values as `$1, $2...` params, never by building the SQL string yourself.
- **Changing the schema**: edit `db/schema.sql` and run `npm run db:setup`. It only
  creates tables that are missing, so changes to an existing table need an
  `ALTER TABLE` run by hand (locally and on Neon).
- **In templates, `<%= %>` escapes HTML and `<%- %>` does not.** Use `<%- %>` only
  for `include(...)` or HTML you trust.
- **The logged-in user** is `req.user` in handlers and `locals.user` in templates
  (`undefined` when logged out).
- **EJS templates are checked on save in VS Code.** Install the recommended
  extensions when prompted. Prettier formats `.ejs` files on save, and Run on Save
  runs `scripts/lint-ejs.js` on the saved file (errors show in the Output panel
  under "Run On Save"). Biome does not handle `.ejs` files.
