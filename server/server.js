const express = require("express");
const path = require("node:path");
const { createClient } = require("@supabase/supabase-js");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const projectRoot = path.join(__dirname, "..");

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY
);

const liveServerOrigins = [
  "http://127.0.0.1:5500",
  "http://localhost:5500"
];


app.use(["/api/sites", "/api/issues"], (req, res, next) => {
  const origin = req.get("Origin");

  res.vary("Origin");

  if (liveServerOrigins.includes(origin)) {
  res.set("Access-Control-Allow-Origin", origin);
 res.set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
}

  next();
});

app.options(
  ["/api/sites", "/api/sites/:id", "/api/issues", "/api/issues/:id"],
  (req, res) => {
    res.sendStatus(204);
  }
);

async function requireDeveloper(req, res, next) {
  res.set("Cache-Control", "no-store");

  const token = req.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];

  if (!token) {
    return res.status(401).json({
      error: "Увійди в кабінет."
    });
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error && (!error.status || error.status >= 500)) {
    return res.status(503).json({
      error: "Не вдалося перевірити сесію."
    });
  }

  if (error || !data?.user) {
    return res.status(401).json({
      error: "Увійди в кабінет."
    });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError) {
    return res.status(500).json({
      error: "Не вдалося перевірити роль."
    });
  }

  if (!profile || !["admin", "developer"].includes(profile.role)) {
    return res.status(403).json({
      error: "Немає доступу до кабінету."
    });
  }

  req.userId = data.user.id;
  req.role = profile.role;

  next();
}

function requireAdmin(req, res, next) {
  if (req.role !== "admin") {
    return res.status(403).json({
      error: "Доступ тільки для адміністратора."
    });
  }

  next();
}

app.get("/api/sites", requireDeveloper, async (req, res) => {
  let query = supabase
    .from("sites")
    .select("id, name, domain")
    .order("name");

  if (req.role === "developer") {
    query = query.eq("owner_id", req.userId);
  }

  const [sites, counts] = await Promise.all([
    query,
    supabase
      .from("site_open_issue_counts")
      .select("id, open_issues")
  ]);

  if (sites.error || counts.error) {
    return res.status(500).json({
      error: "Не вдалося завантажити проєкти."
    });
  }

  const openBySite = new Map(
    counts.data.map((site) => [site.id, site.open_issues])
  );

  const projects = sites.data.map((site) => ({
    ...site,
    openIssues: openBySite.get(site.id) ?? 0
  }));

  res.json({
    sites: projects,
    role: req.role
  });
});

app.post("/api/sites", requireDeveloper, express.json({ limit: "4kb" }), async (req, res) => {
  const { name, domain } = req.body || {};
  const cleanName = typeof name === "string" ? name.trim() : "";
  const address = typeof domain === "string" ? domain.trim() : "";

  if (!cleanName || cleanName.length > 100 || !address || address.length > 1000) {
    return res.status(400).json({ error: "Вкажи назву та посилання на проєкт." });
  }

  let url;
  try {
    url = new URL(address);
  } catch {
    return res.status(400).json({ error: "Введи повне посилання, починаючи з https://." });
  }

  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    return res.status(400).json({ error: "Вкажи звичайне HTTP або HTTPS посилання." });
  }

  const { data, error } = await supabase
    .from("sites")
    .insert({
  id: require("node:crypto").randomUUID(),
  name: cleanName,
  domain: url.href,
  owner_id: req.userId
})
    .select("id, name, domain")
    .single();

  if (error) {
    console.error(error.message);
    return res.status(500).json({ error: "Не вдалося додати проєкт." });
  }

  res.status(201).json({ ...data, openIssues: 0 });
});

app.get("/api/issues", requireDeveloper, async (req, res) => {
  let query = supabase
    .from("issues")
    .select("id, site_id, title, status, sites!inner(id)")
    .order("id", { ascending: false });

  if (req.role === "developer") {
    query = query.eq("sites.owner_id", req.userId);
  }

  const { data, error } = await query;

  if (error) {
    return res.status(500).json({
      error: "Не вдалося завантажити заявки."
    });
  }

  res.json(data);
});

app.get("/api/issues/:id", requireDeveloper, async (req, res) => {
  let query = supabase
    .from("issues")
    .select(`
  id,
  site_id,
  title,
  description,
  status,
  steps_to_reproduce,
  expected_result,
  viewport_width,
  created_at,
  sites!inner(id)
`)
    .eq("id", req.params.id);

  if (req.role === "developer") {
    query = query.eq("sites.owner_id", req.userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error?.code === "22P02" || (!error && !data)) {
    return res.status(404).json({
      error: "Заявку не знайдено."
    });
  }

  if (error) {
    return res.status(500).json({
      error: "Не вдалося завантажити заявку."
    });
  }

  res.json(data);
});

app.post("/api/issues", requireDeveloper, requireAdmin, express.json({ limit: "64kb" }), async (req, res) => {
 const {
  site, title, description, steps, expected, viewport
} = req.body || {};

const cleanSteps = typeof steps === "string" ? steps.trim() : "";
const cleanExpected = typeof expected === "string" ? expected.trim() : "";

if (
  cleanSteps.length > 2000 ||
  cleanExpected.length > 2000 ||
  (viewport != null && (
    !Number.isInteger(viewport) ||
    viewport < 1 ||
    viewport > 10000
  ))
) {
  return res.status(400).json({
    error: "Перевір правильність заповнення полів."
  });
}

  const cleanTitle = typeof title === "string" ? title.trim() : "";
  const cleanDescription = typeof description === "string"
    ? description.trim()
    : "";

  if (
    typeof site !== "string" ||
    !site.trim() ||
    !cleanTitle ||
    cleanTitle.length > 150 ||
    !cleanDescription ||
    cleanDescription.length > 3000
  ) {
    return res.status(400).json({
      error: "Вибери сайт і перевір назву та опис."
    });
  }

 const { error } = await supabase.from("issues").insert({
  site_id: site.trim(),
  title: cleanTitle,
  description: cleanDescription,
  steps_to_reproduce: cleanSteps || null,
  expected_result: cleanExpected || null,
  viewport_width: viewport ?? null
});

  if (error?.code === "23503") {
    return res.status(400).json({ error: "Вибраного сайту немає в базі." });
  }

  if (error) {
    console.error(error.message);
    return res.status(500).json({ error: "Не вдалося зберегти заявку." });
  }

  res.status(201).json({ ok: true });
});
app.patch("/api/issues/:id", requireDeveloper, express.json(), async (req, res) => {
  const { status, previousStatus } = req.body || {};

  const statuses = [
    "new",
    "in_progress",
    "review",
    "closed"
  ];

  if (!statuses.includes(status) || !statuses.includes(previousStatus)) {
    return res.status(400).json({
      error: "Неправильний статус."
    });
  }

  if (!/^\d+$/.test(req.params.id)) {
    return res.status(400).json({
      error: "Неправильний номер заявки."
    });
  }

  if (
    req.role === "developer" &&
    (!["in_progress", "review"].includes(status) ||
      previousStatus === "closed")
  ) {
    return res.status(403).json({
      error: "Недостатньо прав для зміни статусу."
    });
  }

  const { data, error } = await supabase.rpc("update_issue_status", {
    p_issue_id: req.params.id,
    p_user_id: req.userId,
    p_status: status,
    p_previous_status: previousStatus
  });

  if (error) {
    console.error(error.message);

    return res.status(500).json({
      error: "Не вдалося оновити статус."
    });
  }

  if (!data) {
    return res.status(409).json({
      error: "Заявка змінилася або недоступна. Онови сторінку."
    });
  }

  res.json({ status });
});
app.delete("/api/issues/:id", requireDeveloper, requireAdmin, async (req, res) => {
  const { data, error } = await supabase
    .from("issues")
    .delete()
    .eq("id", req.params.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return res.status(500).json({
      error: "Не вдалося видалити заявку."
    });
  }

  if (!data) {
    return res.status(404).json({
      error: "Заявку не знайдено."
    });
  }

  res.json({ message: "Заявку видалено." });
});

app.delete("/api/sites/:id", requireDeveloper, requireAdmin, async (req, res) => {
  const { data, error } = await supabase.rpc("delete_empty_site", {
    p_site_id: req.params.id
  });

  if (data === "has_issues" || error?.code === "23503") {
    return res.status(409).json({
      error: "Спочатку видаліть усі заявки цього проєкту."
    });
  }

  if (data === "missing") {
    return res.status(404).json({
      error: "Проєкт не знайдено."
    });
  }

  if (error || data !== "deleted") {
    return res.status(500).json({
      error: "Не вдалося видалити проєкт."
    });
  }

  res.json({ message: "Проєкт видалено." });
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

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Proofly працює на порту ${PORT}`);
});