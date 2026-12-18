import path from "node:path";
import argon2 from "argon2";
import pgSession from "connect-pg-simple";
import express from "express";
import session from "express-session";
import { pool } from "./db/pool.js";
import passport from "./passport-config.js";
import authenticationRouter from "./routes/authenticationRouter.js";
import homeRouter from "./routes/homeRouter.js";
import joinRouter from "./routes/joinRouter.js";
import messagesRouter from "./routes/messagesRouter.js";

const app = express();
const PostgresStore = pgSession(session);
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.set("trust proxy", 1);
app.set("views", path.join(import.meta.dirname, "views"));
app.set("view engine", "ejs");
app.use(express.static(path.join(import.meta.dirname, "public")));

app.use(
  session({
    store: new PostgresStore({
      pool: pool,
      tableName: "session",
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24, // 1 day,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    },
  }),
);
app.use(passport.initialize());
app.use(passport.session());

app.use(authenticationRouter);
app.use(homeRouter);
app.use(joinRouter);
app.use(messagesRouter);

app.use((_req, res) => {
  res.status(404).render("404", { PageTitle: "Page not found" });
});

app.listen(PORT, (err) => {
  if (err) {
    console.error(err);
    return;
  }

  console.log(`Listening to PORT: ${PORT}`);
});
