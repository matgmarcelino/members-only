import argon2 from "argon2";
import passport from "passport";
import { insertUser } from "../db/authentication.js";

export async function registerGet(req, res, next) {
  res.render("register", { PageTitle: "Register a new user" });
}

export async function registerPost(req, res, next) {
  const { first_name, last_name, username, password } = req.body;
  const errors = [];

  if (!first_name?.trim()) errors.push({ msg: "First name is required." });
  if (!last_name?.trim()) errors.push({ msg: "Last name is required." });
  if (!username?.trim()) errors.push({ msg: "Username is required." });
  if (!password || password.length < 8)
    errors.push({ msg: "Password must be at least 8 characters." });

  if (errors.length) {
    return res.status(400).render("register", {
      PageTitle: "Register a new user",
      errors,
      user: { first_name, last_name, username },
    });
  }

  const hashedPassword = await argon2.hash(password);

  const newUser = await insertUser({
    first_name,
    last_name,
    username,
    hashedPassword,
  });
  if (!newUser) {
    return res.status(400).render("register", {
      PageTitle: "Register a new user",
      errors: [{ msg: "That username is already taken. " }],
      user: { first_name, last_name, username },
    });
  }

  // log in automatically
  req.login(newUser, (err) => {
    if (err) return next(err);
    res.redirect("/");
  });
}

export async function loginGet(req, res, next) {
  const messages = req.session.messages ?? [];
  req.session.messages = [];
  res.render("login", {
    PageTitle: "Log in",
    errors: messages.map((msg) => ({ msg })),
  });
}

export function loginPost(req, res, next) {
  passport.authenticate("local", {
    successRedirect: "/",
    failureRedirect: "/login",
    failureMessage: true,
  })(req, res, next);
}

export function logoutGet(req, res) {
  res.redirect("/");
}

export async function logoutPost(req, res, next) {
  req.logout((err) => {
    if (err) {
      next(err);
    }

    res.redirect("/");
  });
}
