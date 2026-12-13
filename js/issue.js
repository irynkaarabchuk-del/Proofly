function renderIssue(issue, site) {
  const status = issueStatuses[issue.status];
  const badge = document.querySelector("#issue-status");

  document.title = `${issue.title} — Proofly`;
  document.querySelector("#issue-number").textContent = `Заявка №${issue.id}`;
  document.querySelector("#issue-title").textContent = issue.title;
  document.querySelector("#issue-description").textContent = issue.description;
  document.querySelector("#issue-site").textContent = site?.name || issue.site_id;
  document.querySelector("#issue-back").href =
    `issues.html?site=${encodeURIComponent(issue.site_id)}`;

  badge.textContent = status?.label || issue.status;
  badge.className = `badge ${status?.className || ""}`;
}