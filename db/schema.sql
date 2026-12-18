-- Database tables. Apply with `npm run db:setup` (safe to run more than once).

CREATE TABLE IF NOT EXISTS users (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  first_name    text NOT NULL,
  last_name     text NOT NULL,
  username      text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  is_member     boolean NOT NULL DEFAULT false,
  is_admin      boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS messages (
  id      integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title   text NOT NULL,
  body    text NOT NULL,
  "time"  timestamptz NOT NULL DEFAULT now(),
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE
);

-- Login sessions, used by connect-pg-simple (see src/app.js).
CREATE TABLE IF NOT EXISTS session (
  sid    varchar NOT NULL PRIMARY KEY,
  sess   json NOT NULL,
  expire timestamp(6) NOT NULL
);

CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON session (expire);
