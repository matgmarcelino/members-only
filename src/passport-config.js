import argon2 from "argon2";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { pool } from "./db/pool.js";

passport.use(
  new LocalStrategy(async (username, password, done) => {
    try {
      const { rows } = await pool.query(
        "SELECT * FROM users WHERE username = $1",
        [username],
      );
      const user = rows[0];

      // user not found
      if (!user)
        return done(null, false, {
          message: "Incorrect username or password.",
        });

      // verifying passport
      const isValid = await argon2.verify(user.password_hash, password);
      if (!isValid) {
        return done(null, false, {
          message: "Incorrect username or password.",
        });
      }

      // success
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }),
);

passport.serializeUser((user, done) => {
  return done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const { rows } = await pool.query("SELECT * FROM users WHERE id = $1", [
      id,
    ]);
    return done(null, rows[0]);
  } catch (err) {
    return done(err);
  }
});

export default passport;
