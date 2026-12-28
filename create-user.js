const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

async function main() {
  const [username, password] = process.argv.slice(2);
  if (!username || !password || password.length < 8) {
    console.log("Use: node --env-file=.env create-user.js USER PASSWORD (8+ characters)");
    return;
  }

  const db = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: process.env.DB_PASSWORD,
    database: "app",
  });

  const hash = await bcrypt.hash(password, 10);
  await db.execute(
    "INSERT INTO users (username, password_hash) VALUES (?, ?)",
    [username, hash],
  );
  console.log("User created!");
  await db.end();
}

main();