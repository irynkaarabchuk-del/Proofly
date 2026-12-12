async function openCabinet() {
  const message = document.querySelector("#cabinet-message");

  try {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
      window.location.replace("index.html");
      return;
    }

    const response = await fetchDeveloperSites(data.session);

    if (response.status === 401 || response.status === 403) {
      await supabaseClient.auth.signOut({ scope: "local" });
      window.location.replace("index.html");
      return;
    }

    if (!response.ok) {
      throw new Error("Не вдалося завантажити кабінет");
    }

    const sites = await response.json();

    for (const counter of document.querySelectorAll("[data-site]")) {
      const site = sites.find((item) => item.id === counter.dataset.site);

      counter.textContent = site
        ? `Відкриті заявки: ${site.openIssues}`
        : "Дані недоступні";
    }

    for (const section of document.querySelectorAll("[data-developer-content]")) {
      section.hidden = false;
    }

    message.hidden = true;
  } catch {
    message.textContent = "Не вдалося відкрити кабінет. Перевір, чи запущений Express.";
  }
}

openCabinet();