// Fills the database with fake users and messages: `npm run db:populate`.
//
//   npm run db:populate                    50 users, 500 messages (defaults)
//   npm run db:populate -- --users 200 --messages 5000
//   npm run db:populate -- --reset         delete the fake users (and their messages) first
//
// The data is generated from a fixed seed, so the same options always produce the
// same users. Running it twice does nothing the second time: users that already
// exist are skipped, and messages are only created for users inserted by this run.
// Every fake user can log in with the password below.
import { parseArgs } from "node:util";
import argon2 from "argon2";
import { pool } from "../src/db/pool.js";

const SEED_PASSWORD = "password123";
const DAY = 24 * 60 * 60 * 1000;

const { values: opts } = parseArgs({
  options: {
    users: { type: "string", default: "50" },
    messages: { type: "string", default: "500" },
    days: { type: "string", default: "365" },
    reset: { type: "boolean", default: false },
  },
});

const userCount = Number.parseInt(opts.users, 10);
const messageCount = Number.parseInt(opts.messages, 10);
const historyDays = Number.parseInt(opts.days, 10);

// Small seeded PRNG (mulberry32) so runs are reproducible.
let seed = 0x5eed;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (list) => list[Math.floor(random() * list.length)];
const between = (min, max) => min + random() * (max - min);

const FIRST_NAMES = [
  "Ana", "Bruno", "Carla", "Diego", "Elena", "Felipe", "Gabriela", "Hugo",
  "Isabela", "João", "Karen", "Lucas", "Mariana", "Nicolas", "Olivia", "Pedro",
  "Quinn", "Rafael", "Sofia", "Thiago", "Ursula", "Victor", "Wendy", "Xavier",
  "Yara", "Zoe", "Alex", "Sam", "Jordan", "Taylor", "Morgan", "Riley",
];
const LAST_NAMES = [
  "Silva", "Santos", "Oliveira", "Souza", "Costa", "Pereira", "Almeida",
  "Ferreira", "Rodrigues", "Gomes", "Martins", "Araújo", "Smith", "Johnson",
  "Brown", "Garcia", "Miller", "Davis", "Wilson", "Moore", "Clark", "Lewis",
  "Walker", "Hall", "Young", "King",
];
const TITLES = [
  "Hello everyone", "First post!", "Quick question", "Anyone else?",
  "Unpopular opinion", "Weekend plans", "Book recommendation", "Coffee or tea?",
  "Finally a member", "Secret meeting", "Who wrote this?", "Lost my keys",
  "Good news", "Bad news", "Random thought", "Help needed", "Thank you all",
  "Movie night", "Debugging again", "The password", "Mystery solved",
  "Rainy day", "New here", "Long time no see", "Hot take", "Did you know?",
  "Late night thoughts", "Monday again", "Tip of the day", "Fun fact",
];
const SENTENCES = [
  "Just wanted to say hi to everyone in here.",
  "Does anyone know who keeps changing the club passcode?",
  "I finally fixed that bug that has been haunting me all week.",
  "The coffee machine on the third floor is broken again.",
  "Can someone recommend a good fantasy book?",
  "I think pineapple on pizza is underrated.",
  "Spent the whole afternoon refactoring and it was worth it.",
  "Remember to drink water today.",
  "Who is up for a game night this Friday?",
  "I can't believe it's already this late.",
  "Tabs are better than spaces and I will not be taking questions.",
  "My cat just walked across my keyboard and pushed to main.",
  "Does anybody actually read the terms of service?",
  "Learned something new about SQL joins today.",
  "The best part of being a member is seeing who wrote what.",
  "I'm convinced the anonymous posts are all from the same person.",
  "Went for a long walk and came back with three new ideas.",
  "Has anyone tried the new place downtown?",
  "This club is the only place on the internet I trust.",
  "Reminder: be kind to each other.",
  "I've been staring at this error message for an hour.",
  "Sunsets have been incredible lately.",
  "Who else is running on four hours of sleep?",
  "Hot chocolate is a valid breakfast.",
  "Please stop leaving dishes in the sink.",
  "I just reread my old posts and wow.",
  "Some days the code writes itself, today is not one of those days.",
  "Big thanks to whoever helped me yesterday.",
];

function buildUsers() {
  const users = [];
  const taken = new Set();
  for (let i = 0; i < userCount; i++) {
    const first_name = pick(FIRST_NAMES);
    const last_name = pick(LAST_NAMES);
    const base = `${first_name}.${last_name}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    let username = base;
    for (let n = 2; taken.has(username); n++) username = `${base}${n}`;
    taken.add(username);

    // The first user is always an admin; ~5% more are admins, ~40% members.
    // Admins are always members too.
    const is_admin = i === 0 || random() < 0.05;
    const is_member = is_admin || random() < 0.4;

    users.push({
      first_name,
      last_name,
      username,
      is_member,
      is_admin,
      // When this user "signed up": their messages can only come after this.
      joinedAt: Date.now() - between(1, historyDays) * DAY,
    });
  }
  return users;
}

function buildMessages(insertedUsers) {
  const now = Date.now();
  const messages = [];
  for (let i = 0; i < messageCount; i++) {
    const owner = pick(insertedUsers);
    const time = new Date(between(owner.joinedAt, now));
    const sentenceCount = 1 + Math.floor(random() * 3);
    const body = Array.from({ length: sentenceCount }, () =>
      pick(SENTENCES),
    ).join(" ");
    messages.push({ title: pick(TITLES), body, time, user_id: owner.id });
  }
  return messages.sort((a, b) => a.time - b.time);
}

async function main() {
  if (![userCount, messageCount, historyDays].every((n) => n >= 0)) {
    throw new Error("--users, --messages and --days must be non-negative numbers.");
  }

  const users = buildUsers();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    if (opts.reset) {
      // ON DELETE CASCADE removes their messages too.
      const { rowCount } = await client.query(
        "DELETE FROM users WHERE username = ANY($1::text[])",
        [users.map((u) => u.username)],
      );
      console.log(`Removed ${rowCount} fake users and their messages.`);
    }

    // One hash shared by every fake user: argon2 is deliberately slow.
    const passwordHash = await argon2.hash(SEED_PASSWORD);

    const { rows: inserted } = await client.query(
      `INSERT INTO users (first_name, last_name, username, password_hash, is_member, is_admin)
       SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::bool[], $6::bool[])
       ON CONFLICT (username) DO NOTHING
       RETURNING id, username`,
      [
        users.map((u) => u.first_name),
        users.map((u) => u.last_name),
        users.map((u) => u.username),
        users.map(() => passwordHash),
        users.map((u) => u.is_member),
        users.map((u) => u.is_admin),
      ],
    );

    const byUsername = new Map(users.map((u) => [u.username, u]));
    const insertedUsers = inserted.map((row) => ({
      ...byUsername.get(row.username),
      id: row.id,
    }));

    let messages = [];
    if (insertedUsers.length > 0) {
      messages = buildMessages(insertedUsers);
      await client.query(
        `INSERT INTO messages (title, body, time, user_id)
         SELECT * FROM unnest($1::text[], $2::text[], $3::timestamptz[], $4::int[])`,
        [
          messages.map((m) => m.title),
          messages.map((m) => m.body),
          messages.map((m) => m.time),
          messages.map((m) => m.user_id),
        ],
      );
    }

    await client.query("COMMIT");

    const skipped = users.length - insertedUsers.length;
    console.log(
      `Inserted ${insertedUsers.length} users and ${messages.length} messages` +
        (skipped ? ` (${skipped} users already existed and were skipped).` : "."),
    );
    if (insertedUsers.length > 0) {
      const admin = insertedUsers.find((u) => u.is_admin);
      console.log(`Every fake user's password is "${SEED_PASSWORD}".`);
      if (admin) console.log(`Try logging in as the admin "${admin.username}".`);
    }
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

try {
  await main();
} catch (err) {
  console.error(`Could not populate the database:\n${err.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
