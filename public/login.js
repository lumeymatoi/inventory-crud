const form = document.getElementById("login");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const res = await fetch("/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.fromEntries(new FormData(form))),
  });

  if (res.ok) {
    location.href = "index.html";
    return;
  }
  const data = await res.json();
  document.getElementById("error").textContent = data.error;
});