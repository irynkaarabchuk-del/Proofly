const express = require("express");
const path = require("node:path");

const app = express();
const PORT = 3000;
const projectRoot = path.join(__dirname, "..");

const sites = [
  { id: "organick", openIssues: 6 },
  { id: "portfolio", openIssues: 2 }
];

const liveServerOrigins = [
  "http://127.0.0.1:5500",
  "http://localhost:5500"
];

app.get("/api/sites", (req, res) => {
  const origin = req.get("Origin");

  res.vary("Origin");

  if (liveServerOrigins.includes(origin)) {
    res.set("Access-Control-Allow-Origin", origin);
  }

  res.json(sites);
});

app.use("/css", express.static(path.join(projectRoot, "css")));
app.use("/js", express.static(path.join(projectRoot, "js")));

const pages = ["index", "sites", "issues", "issue", "report"];

for (const page of pages) {
  app.get(`/${page}.html`, (req, res) => {
    res.sendFile(path.join(projectRoot, `${page}.html`));
  });
}

app.get("/", (req, res) => {
  res.redirect("/index.html");
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`Proofly працює на http://127.0.0.1:${PORT}`);
});