// Lets logged-in users through; sends everyone else to the login page.
export function ensureAuthenticated(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.redirect("/login");
}
