import { getMessages } from "../db/home.js";

export async function homeGet(req, res) {
  const messages = await getMessages();
  res.render("index", { PageTitle: "Home", user: req.user, messages });
}
