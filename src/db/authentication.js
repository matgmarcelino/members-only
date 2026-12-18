import { pool } from "./pool.js";

export async function insertUser(user) {
  const { rows } = await pool.query(
    `INSERT INTO users 
    (first_name, last_name, username, password_hash)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (username) DO NOTHING
     RETURNING id, username`,
    [user.first_name, user.last_name, user.username, user.hashedPassword],
  );

  return rows[0] ?? null;
}
