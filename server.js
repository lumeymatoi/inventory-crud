const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: process.env.DB_PASSWORD,
  database: "app",
});

function getError(name, quantity, price) {
  if (!name || !name.trim()) return "Name is required";
  if (quantity === "" || !Number.isInteger(Number(quantity)) || Number(quantity) < 0) return "Invalid quantity";
  if (price === "" || !(Number(price) >= 0)) return "Invalid price";
  return null;
}

app.get("/products", async (req, res) => {
  const [rows] = await db.query("SELECT * FROM products");
  res.json(rows);
});

app.post("/products", async (req, res) => {
  const { name, quantity, price } = req.body;
  const error = getError(name, quantity, price);
  if (error) return res.status(400).json({ error });

  await db.execute(
    "INSERT INTO products (name, quantity, price) VALUES (?, ?, ?)",
    [name, quantity, price],
  );
  res.sendStatus(201);
});

app.delete("/products/:id", async (req, res) => {
  await db.execute("DELETE FROM products WHERE id = ?", [req.params.id]);
  res.sendStatus(204);
});

app.put("/products/:id", async (req, res) => {
  const { name, quantity, price } = req.body;
  const error = getError(name, quantity, price);
  if (error) return res.status(400).json({ error });
  await db.execute(
    "UPDATE products SET name = ?, quantity = ?, price = ? WHERE id = ?",
    [name, quantity, price, req.params.id],
  );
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

  await db.execute(
    "INSERT INTO movements (product_id, amount) VALUES (?, ?)",
    [req.params.id, amount],
  );
  res.sendStatus(201);
});

app.get("/movements", async (req, res) => {
  const [rows] = await db.query(`
    SELECT m.id, p.name, m.amount, m.created_at
    FROM movements m
    JOIN products p ON p.id = m.product_id
    ORDER BY m.id DESC
    LIMIT 10
  `);
  res.json(rows);
});

app.listen(3000, () => console.log("Running at http://localhost:3000"));
