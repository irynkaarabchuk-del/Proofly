async function openCabinet() {
  const message = document.querySelector("#cabinet-message");
  const params = new URLSearchParams(window.location.search);

  try {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error || !data.session) {
      window.location.replace("index.html");
      return;
    }

    const session = data.session;
    const isIssue = Boolean(document.querySelector("#issue-title"));
    const isList = Boolean(document.querySelector("#issue-rows"));
    const issueId = params.get("id");

    if (isIssue && !issueId) {
      message.textContent = "Відкрий заявку зі списку «Мої сайти».";
      return;
    }

    const responses = await Promise.all([
      fetchDeveloperSites(session),
      isIssue ? fetchDeveloperSites(session, `/api/issues/${encodeURIComponent(issueId)}`) :
        isList ? fetchDeveloperSites(session, "/api/issues") : Promise.resolve(null)
    ]);

    if (responses.some((response) => response?.status === 401 || response?.status === 403)) {
      await supabaseClient.auth.signOut({ scope: "local" });
      window.location.replace("index.html");
      return;
    }

    const [siteResponse, issueResponse] = responses;

    if (issueResponse?.status === 404) {
      message.textContent = "Заявку не знайдено.";
      return;
    }

    if (!siteResponse.ok || (issueResponse && !issueResponse.ok)) {
      throw new Error("Не вдалося завантажити дані.");
    }

    const result = await siteResponse.json();
const sites = result.sites;

const adminActions = document.querySelector("#admin-actions");

if (adminActions && result.role === "admin") {
  adminActions.hidden = false;
}

    if (isIssue) {
      const issue = await issueResponse.json();
      const site = sites.find((site) => site.id === issue.site_id);

      renderIssue(issue, site, result.role);
    } else if (isList) {
      const requestedId = params.get("site") || window.location.hash.slice(1);
      const site = requestedId
        ? sites.find((item) => item.id === requestedId)
        : sites[0];

      if (!site) {
        message.textContent = "Проєкт не знайдено.";
        return;
      }

      renderIssues(await issueResponse.json(), site);
    } else {
      for (const site of sites) {
        addSiteCard(site, result.role);
      }
      initProjectForm(session, result.role);
    }

    for (const section of document.querySelectorAll("[data-developer-content]")) {
      section.hidden = false;
    }

    message.hidden = true;
  } catch {
    message.textContent = "Не вдалося відкрити кабінет. Перевір Express і Supabase.";
  }
}

function addSiteCard(site, role) {
  const template = document.querySelector("#site-card-template");
  const card = template.content.cloneNode(true);
  const heading = card.querySelector(".site-cover");

  heading.textContent = site.name;
  if (site.id === "portfolio") {
    heading.classList.replace("site-cover-organick", "site-cover-portfolio");
  }

 const domain = card.querySelector(".site-domain");

domain.textContent = site.domain;

if (site.domain.startsWith("https://") ||
    site.domain.startsWith("http://")) {
  domain.href = site.domain;
} else {
  domain.href = `https://${site.domain}`;
}
  card.querySelector(".badge").textContent = `Відкриті заявки: ${site.openIssues}`;
  card.querySelector(".text-link").href = `issues.html?site=${encodeURIComponent(site.id)}`;
const deleteButton = card.querySelector(".delete-button");
const article = card.querySelector(".site-card");

if (role === "admin") {
  deleteButton.hidden = false;

  deleteButton.addEventListener("click", async () => {
    deleteButton.disabled = true;

    const deleted = await deleteItem(
      `/api/sites/${encodeURIComponent(site.id)}`,
      `Видалити проєкт «${site.name}»?`
    );

    if (deleted) {
      article.remove();
    }

    deleteButton.disabled = false;
  });
}
  document.querySelector("#site-grid").append(card);
}

function initProjectForm(session, role) {
  const form = document.querySelector("#project-form");
  const message = document.querySelector("#project-message");
  const button = form.querySelector("button");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    message.textContent = "";

    try {
      const response = await fetch(`${apiBase}/api/sites`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: form.elements.name.value,
          domain: form.elements.domain.value
        })
      });

      const result = await response.json();

      if (!response.ok) {
        message.textContent = result.error || "Не вдалося додати проєкт.";
        return;
      }

      addSiteCard(result, role);
      form.reset();
      message.textContent = "Проєкт додано.";
    } catch {
      message.textContent = "Не вдалося підключитися до сервера.";
    } finally {
      button.disabled = false;
    }
  });
}

openCabinet();

const logoutButton = document.querySelector("#logout-button");

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;

  try {
    const { error } = await supabaseClient.auth.signOut({
      scope: "local"
    });

    if (error) {
      alert("Не вдалося вийти.");
      return;
    }

    window.location.replace("index.html");
  } catch {
    alert("Помилка підключення до сервера.");
  } finally {
    logoutButton.disabled = false;
  }
});