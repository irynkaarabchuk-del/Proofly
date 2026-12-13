const issueStatuses = {
  new: { label: "Нова", className: "badge-new" },
  in_progress: { label: "У роботі", className: "badge-work" },
  review: { label: "На перевірці", className: "badge-review" },
 closed: { label: "Закрита", className: "badge-closed" }
};

function renderIssues(issues, site) {
  const body = document.querySelector("#issue-rows");
  document.querySelector("#issue-site-name").textContent = site.name;

  const siteIssues = issues.filter((issue) => issue.site_id === site.id);
  body.replaceChildren();

  if (siteIssues.length === 0) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = 3;
    cell.textContent = "Для цього проєкту ще немає заявок.";
    return;
  }

  for (const issue of siteIssues) {
    const row = body.insertRow();
    row.insertCell().textContent = `#${issue.id}`;

    const title = document.createElement("th");
    title.scope = "row";

    const link = document.createElement("a");
    link.className = "text-link";
    link.href = `issue.html?id=${encodeURIComponent(issue.id)}`;
    link.textContent = issue.title;
    title.append(link);
    row.append(title);

    const status = issueStatuses[issue.status];
    const badge = document.createElement("span");
    badge.className = `badge ${status?.className || ""}`;
    badge.textContent = status?.label || issue.status;
    row.insertCell().append(badge);
  }
}