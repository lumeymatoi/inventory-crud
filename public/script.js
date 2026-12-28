const form = document.getElementById("form");
const list = document.getElementById("list");
const search = document.getElementById("search");
let editingId = null;

function showMessage(text) {
  const message = document.getElementById("message");
  message.textContent = text;
  setTimeout(() => (message.textContent = ""), 3000);
}

const money = (value) =>
  Number(value).toLocaleString("en-US", { style: "currency", currency: "USD" });

function filter() {
  const term = search.value.toLowerCase();
  for (const li of list.children) {
    li.hidden = !li.dataset.name.includes(term);
  }
}

function reset() {
  editingId = null;
  form.reset();
  form.querySelector("button").textContent = "Add";
}

async function loadHistory() {
  const movements = await (await fetch("/movements")).json();

  document.getElementById("history").replaceChildren(
    ...movements.map((m) => {
      const li = document.createElement("li");
      const date = new Date(m.created_at).toLocaleString("en-US");
      const sign = m.amount > 0 ? "+" : "";
      li.textContent = `${date} | ${m.name} | ${sign}${m.amount}`;
      return li;
    }),
  );
}

async function load() {
    const response = await fetch("/products");
  if (response.status === 401) {
    location.href = "login.html";
    return;
  }
  const products = await response.json();

  const units = products.reduce((sum, p) => sum + p.quantity, 0);
  const total = products.reduce(
    (sum, p) => sum + p.quantity * Number(p.price),
    0,
  );
  document.getElementById("summary").textContent =
    `${products.length} products | ${units} units | Total: ${money(total)}`;

  list.replaceChildren(
    ...products.map((p) => {
      const li = document.createElement("li");
      li.dataset.name = p.name.toLowerCase();

      const text = document.createElement("span");
      text.textContent = `${p.name} | ${p.quantity} units | ${money(p.price)}`;
      if (p.quantity < 5) {
        li.className = "low";
        text.textContent += " ⚠️ Low stock";
      }

      const edit = document.createElement("button");
      edit.textContent = "Edit";
      edit.onclick = () => {
        editingId = p.id;
        form.elements["name"].value = p.name;
        form.elements["quantity"].value = p.quantity;
        form.elements["price"].value = p.price;
        form.querySelector("button").textContent = "Save";
      };

      const remove = document.createElement("button");
      remove.textContent = "Delete";
      remove.onclick = async () => {
        if (!confirm(`Delete ${p.name}?`)) return;
        await fetch(`/products/${p.id}`, { method: "DELETE" });
        if (editingId === p.id) reset();
        load();
      };

      const move = document.createElement("button");
      move.textContent = "Stock";
      move.onclick = async () => {
        const amount = prompt("Amount (5 = in, -3 = out):");
        if (amount === null) return;

        const res = await fetch(`/products/${p.id}/movements`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount }),
        });

        if (!res.ok) {
          const data = await res.json();
          showMessage(data.error);
          return;
        }

        showMessage("Stock updated");
        load();
      };

      li.append(text, edit, move, remove);
      return li;
    }),
  );

  filter();
  loadHistory();
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const res = await fetch(editingId ? `/products/${editingId}` : "/products", {
    method: editingId ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.fromEntries(new FormData(form))),
  });

  if (!res.ok) {
    const data = await res.json();
    showMessage(data.error);
    return;
  }

  showMessage(editingId ? "Product updated" : "Product added");
  reset();
  load();
});

search.addEventListener("input", filter);

load();

document.getElementById("logout").addEventListener("click", async () => {
  await fetch("/logout", { method: "POST" });
  location.href = "login.html";
});
