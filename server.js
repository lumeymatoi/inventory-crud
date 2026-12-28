const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 1000 },
  }),
);

app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const [rows] = await db.execute("SELECT * FROM users WHERE username = ?", [
    username ?? "",
  ]);
  const user = rows[0];
  const ok = user && (await bcrypt.compare(password ?? "", user.password_hash));
  if (!ok) return res.status(401).json({ error: "Wrong username or password" });

  req.session.userId = user.id;
  res.sendStatus(204);
});

app.post("/logout", (req, res) => {
  req.session.destroy(() => res.sendStatus(204));
});

app.use(["/products", "/movements"], (req, res, next) => {
  if (!req.session.userId)
    return res.status(401).json({ error: "Please log in" });
  next();
});

const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: process.env.DB_PASSWORD,
  database: "app",
});

function getError(name, quantity, price) {
  if (typeof name !== "string" || !name.trim() || name.length > 100)
    return "Invalid name";
  if (
    String(quantity ?? "") === "" ||
    !Number.isInteger(Number(quantity)) ||
    Number(quantity) < 0
  )
    return "Invalid quantity";
  if (
    String(price ?? "") === "" ||
    !(Number(price) >= 0 && Number(price) <= 99999999)
  )
    return "Invalid price";
  return null;
}

async function saveMovement(id, name, amount) {
  if (amount === 0) return;
  await db.execute(
    "INSERT INTO movements (product_id, product_name, amount) VALUES (?, ?, ?)",
    [id, name, amount],
  );
}

async function findProduct(id) {
  const [rows] = await db.execute("SELECT * FROM products WHERE id = ?", [id]);
  return rows[0];
}

app.get("/products", async (req, res) => {
  const [rows] = await db.query("SELECT * FROM products");
  res.json(rows);
});

app.post("/products", async (req, res) => {
  const { name, quantity, price } = req.body;
  const error = getError(name, quantity, price);
  if (error) return res.status(400).json({ error });

  const [result] = await db.execute(
    "INSERT INTO products (name, quantity, price) VALUES (?, ?, ?)",
    [name, quantity, price],
  );
  await saveMovement(result.insertId, name, Number(quantity));
  res.sendStatus(201);
});

app.put("/products/:id", async (req, res) => {
  const { name, quantity, price } = req.body;
  const error = getError(name, quantity, price);
  if (error) return res.status(400).json({ error });

  const product = await findProduct(req.params.id);
  if (!product) return res.status(404).json({ error: "Product not found" });

  await db.execute(
    "UPDATE products SET name = ?, quantity = ?, price = ? WHERE id = ?",
    [name, quantity, price, product.id],
  );
  await saveMovement(product.id, name, Number(quantity) - product.quantity);
  res.sendStatus(204);
});

app.delete("/products/:id", async (req, res) => {
  const product = await findProduct(req.params.id);
  if (!product) return res.status(404).json({ error: "Product not found" });

  await db.execute("DELETE FROM products WHERE id = ?", [product.id]);
  await saveMovement(product.id, product.name, -product.quantity);
  res.sendStatus(204);
});

app.post("/products/:id/movements", async (req, res) => {
  const amount = Number(req.body.amount);
  if (!Number.isInteger(amount) || amount === 0) {
    return res.status(400).json({ error: "Invalid amount" });
  }

  const [result] = await db.execute(
    "UPDATE products SET quantity = quantity + ? WHERE id = ? AND quantity + ? >= 0",
    [amount, req.params.id, amount],
  );
  if (result.affectedRows === 0) {
    return res.status(400).json({ error: "Not enough stock" });
  }

  const product = await findProduct(req.params.id);
  await saveMovement(product.id, product.name, amount);
  res.sendStatus(201);
});

app.get("/movements", async (req, res) => {
  const [rows] = await db.query(
    "SELECT id, product_name AS name, amount, created_at FROM movements ORDER BY id DESC LIMIT 10",
  );
  res.json(rows);
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

app.listen(3000, () => console.log("Running at http://localhost:3000"));
