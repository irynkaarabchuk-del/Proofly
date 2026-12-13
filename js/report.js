const form = document.querySelector("#report-form");
const message = document.querySelector("#report-message");
const button = form.querySelector('button[type="submit"]');

const apiBase = window.location.port === "5500"
  ? "http://127.0.0.1:3000"
  : "";

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  button.disabled = true;
  message.textContent = "";

  try {
    const response = await fetch(`${apiBase}/api/issues`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        site: form.elements.site.value,
        title: form.elements.title.value,
        description: form.elements.description.value
      })
    });

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      message.textContent = result.error || "Не вдалося надіслати заявку.";
      return;
    }

    form.reset();
    window.location.hash = "sent";
  } catch {
    message.textContent = "Перевір, чи запущений Express, і спробуй ще раз.";
  } finally {
    button.disabled = false;
  }
});

async function loadReportSites() {
  try {
    const response = await fetch(`${apiBase}/api/sites/options`);
    if (!response.ok) {
      throw new Error("Не вдалося завантажити список.");
    }

    const sites = await response.json();

    for (const site of sites) {
      form.elements.site.add(new Option(site.name, site.id));
    }

    button.disabled = sites.length === 0;
    if (sites.length === 0) {
      message.textContent = "Поки немає проєктів для подання заявки.";
    }
  } catch {
    message.textContent = "Не вдалося завантажити сайти. Перевір, чи запущений Express.";
  }
}

loadReportSites();