import { pool } from "./pool.js";

export async function makeMember(userId) {
  const { rows } = await pool.query(
    `UPDATE users SET is_member = true WHERE id = $1 RETURNING id, is_member`,
    [userId],
  );
  return rows[0] ?? null;
}
