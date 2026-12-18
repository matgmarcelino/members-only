import { addMessage, deleteMessage } from "../db/messages.js";

export async function messageCreateGet(req, res) {
  res.render("new-message", { PageTitle: "New Message", user: req.user });
}

export async function messageCreatePost(req, res) {
  const { title, text } = req.body;
  const errors = [];

  if (!title?.trim()) errors.push({ msg: "Message must have a title." });
  if (!text?.trim()) errors.push({ msg: "Message must have body." });

  if (errors.length) {
    return res.status(400).render("new-message", {
      PageTitle: "New Message",
      user: req.user,
      errors,
      message: { title, text },
    });
  }

  const message = await addMessage({
    title: title.trim(),
    text: text.trim(),
    userId: req.user.id,
  });
  if (!message) return res.status(500).send("Could not save message.");

  res.redirect("/");
}

export async function messageDeletePost(req, res) {
  const { id: messageId } = req.params;

  if (!req.user.is_admin) return res.status(403).send("User must be an admin.");

  if (!/^\d+$/.test(messageId)) {
    return res.status(400).send("Message id is not valid.");
  }

  const deleted = await deleteMessage(messageId);
  if (!deleted) return res.status(404).send("Message not found.");
  res.redirect("/");
}
