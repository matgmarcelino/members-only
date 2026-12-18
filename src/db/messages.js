import { pool } from "./pool.js";

export async function addMessage(message) {
  const { rows } = await pool.query(
    `INSERT INTO messages (title, body, time, user_id)
     VALUES ($1, $2, now(), $3)
     ON CONFLICT DO NOTHING
     RETURNING id, title, body, time, user_id`,
    [message.title, message.text, message.userId],
  );

  return rows[0] ?? null;
}

export async function deleteMessage(id) {
  const { rows } = await pool.query(
    `DELETE FROM messages
     WHERE id = $1
     RETURNING id, title, body, time, user_id`,
    [id],
  );

  return rows[0] ?? null;
}
