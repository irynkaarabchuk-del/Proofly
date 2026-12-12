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

const developerIds = (process.env.PROOFLY_DEVELOPER_IDS || "")
  .split(",")
  .map((id) => id.trim());

app.use("/api/sites", (req, res, next) => {
  const origin = req.get("Origin");

  res.vary("Origin");

  if (liveServerOrigins.includes(origin)) {
    res.set("Access-Control-Allow-Origin", origin);
    res.set("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.set("Access-Control-Allow-Headers", "Authorization");
  }

  next();
});

app.options("/api/sites", (req, res) => {
  res.sendStatus(204);
});

async function requireDeveloper(req, res, next) {
  res.set("Cache-Control", "no-store");

  const token = req.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];

  if (!token) {
    return res.status(401).json({ error: "Увійди в кабінет" });
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error && (!error.status || error.status >= 500)) {
    return res.status(503).json({ error: "Не вдалося перевірити сесію" });
  }

  if (error || !data?.user) {
    return res.status(401).json({ error: "Увійди в кабінет" });
  }

  if (!developerIds.includes(data.user.id)) {
    return res.status(403).json({ error: "Немає доступу до кабінету" });
  }

  next();
}

app.get("/api/sites", requireDeveloper, async (req, res) => {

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

const pages = ["index", "report", "sites", "issues", "issue"];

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