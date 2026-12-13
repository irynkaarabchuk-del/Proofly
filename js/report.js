const viewport = document.querySelector("#viewport");

viewport.value = window.innerWidth;
const form = document.querySelector("#report-form");
const message = document.querySelector("#report-message");
const button = form.querySelector('button[type="submit"]');
const layout = document.querySelector(".report-layout");
const accessMessage = document.querySelector("#access-message");

async function loadReportSites() {
  try {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
      window.location.replace("index.html");
      return;
    }

    const response = await fetchDeveloperSites(data.session);

    if (response.status === 401 || response.status === 403) {
      window.location.replace("index.html");
      return;
    }

    if (!response.ok) {
      throw new Error("Помилка завантаження");
    }

    const result = await response.json();

    if (result.role !== "admin") {
      window.location.replace("sites.html");
      return;
    }

    for (const site of result.sites) {
      form.elements.site.add(new Option(site.name, site.id));
    }

    layout.hidden = false;
    accessMessage.hidden = true;

    button.disabled = result.sites.length === 0;

    if (result.sites.length === 0) {
      message.textContent = "Поки немає проєктів.";
    }
  } catch {
    accessMessage.textContent = "Не вдалося перевірити доступ.";
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  button.disabled = true;
  message.textContent = "";

  try {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
      window.location.replace("index.html");
      return;
    }

    const response = await fetch(`${apiBase}/api/issues`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${data.session.access_token}`
      },
      body: JSON.stringify({
  site: form.elements.site.value,
  title: form.elements.title.value,
  description: form.elements.description.value,
  steps: form.elements.steps.value,
  expected: form.elements.expected.value,
  viewport: viewport.valueAsNumber || null
})
    });

    if (response.status === 403) {
      window.location.replace("sites.html");
      return;
    }

    if (response.status === 401) {
      window.location.replace("index.html");
      return;
    }

    if (!response.ok) {
      const result = await response.json();

      message.textContent =
        result.error || "Не вдалося надіслати заявку.";

      return;
    }

    form.reset();
    viewport.value = window.innerWidth;
    window.location.hash = "sent";
  } catch {
    message.textContent = "Не вдалося підключитися до сервера.";
  } finally {
    button.disabled = false;
  }
});

loadReportSites();