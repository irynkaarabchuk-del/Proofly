function renderIssue(issue, site, role) {
  const badge = document.querySelector("#issue-status");
  const form = document.querySelector("#status-form");
  const select = document.querySelector("#status");
  const button = form.querySelector("button");
  const message = document.querySelector("#status-message");

  document.title = `${issue.title} — Proofly`;

  document.querySelector("#issue-number").textContent =
    `Заявка №${issue.id}`;

  document.querySelector("#issue-title").textContent =
    issue.title;

  document.querySelector("#issue-description").textContent =
    issue.description;

  document.querySelector("#issue-site").textContent =
    site?.name || issue.site_id;

  document.querySelector("#issue-back").href =
    `issues.html?site=${encodeURIComponent(issue.site_id)}`;
document.querySelector("#issue-steps").textContent =
  issue.steps_to_reproduce || "Не вказано";

document.querySelector("#issue-expected").textContent =
  issue.expected_result || "Не вказано";

document.querySelector("#issue-viewport").textContent =
  issue.viewport_width
    ? `${issue.viewport_width} px`
    : "Не вказано";

document.querySelector("#issue-created").textContent =
  issue.created_at
    ? new Date(issue.created_at).toLocaleString("uk-UA", {
        dateStyle: "short",
        timeStyle: "short"
      })
    : "Не вказано";
  function showStatus() {
    const status = issueStatuses[issue.status];

    badge.textContent = status?.label || issue.status;
    badge.className = `badge ${status?.className || ""}`;

    select.value = issue.status;
    button.disabled = true;
  }

  showStatus();

  if (role === "developer") {
    select.querySelector('[value="new"]').disabled = true;
    select.querySelector('[value="closed"]').disabled = true;

    if (issue.status === "closed") {
      form.hidden = true;
      return;
    }
  }

  select.addEventListener("change", () => {
    button.disabled = select.value === issue.status;
    message.textContent = "";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    button.disabled = true;
    select.disabled = true;
    message.textContent = "";
    message.classList.remove("error");

    try {
      const { data, error } = await supabaseClient.auth.getSession();

      if (error || !data.session) {
        window.location.replace("index.html");
        return;
      }

      const response = await fetch(
        `${apiBase}/api/issues/${issue.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${data.session.access_token}`
          },
          body: JSON.stringify({
            status: select.value,
            previousStatus: issue.status
          })
        }
      );

      if (response.status === 401) {
        window.location.replace("index.html");
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        message.classList.add("error");
        message.textContent = result.error;
        return;
      }

      issue.status = result.status;

      showStatus();

      message.textContent = "Статус змінено.";

    } catch {
      message.classList.add("error");
      message.textContent = "Не вдалося зберегти статус.";
    } finally {
      select.disabled = false;
      button.disabled = select.value === issue.status;
    }
  });
}