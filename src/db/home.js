import { pool } from "./pool.js";

export async function getMessages() {
  const { rows } = await pool.query(`
    SELECT m.id, m.title, m.body AS text, m.time AS created_at,
           u.first_name, u.last_name
    FROM messages m
    JOIN users u ON u.id = m.user_id
    ORDER BY m.time DESC
  `);

  return rows;
}
