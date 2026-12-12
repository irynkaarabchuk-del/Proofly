const counters = document.querySelectorAll("[data-site]");

async function loadOpenIssueCounts() {
  try {
    const apiBase = window.location.port === "5500"
  ? "http://127.0.0.1:3000"
  : "";

const response = await fetch(`${apiBase}/api/sites`);

    if (!response.ok) {
      throw new Error("Не вдалося отримати список сайтів");
    }

    const sites = await response.json();

    for (const counter of counters) {
      const site = sites.find((item) => item.id === counter.dataset.site);

      counter.textContent = site
        ? `Відкриті заявки: ${site.openIssues}`
        : "Дані недоступні";
    }
  } catch (error) {
    console.error(error);

    for (const counter of counters) {
      counter.textContent = "Не вдалося завантажити";
    }
  }
}

loadOpenIssueCounts();