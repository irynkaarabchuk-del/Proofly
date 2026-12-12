const express = require("express");
const path = require("node:path");
const { createClient } = require("@supabase/supabase-js");

const app = express();
const PORT = 3000;
const projectRoot = path.join(__dirname, "..");

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY
);

const liveServerOrigins = [
  "http://127.0.0.1:5500",
  "http://localhost:5500"
];

app.get("/api/sites", async (req, res) => {
  const origin = req.get("Origin");

  res.vary("Origin");

  if (liveServerOrigins.includes(origin)) {
    res.set("Access-Control-Allow-Origin", origin);
  }

  const { data, error } = await supabase
    .from("site_open_issue_counts")
    .select("id, open_issues")
    .order("id");

  if (error) {
    console.error(error.message);
    return res.status(500).json({ error: "Не вдалося отримати лічильники" });
  }

  const sites = data.map((site) => ({
    id: site.id,
    openIssues: site.open_issues
  }));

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