const projectUrl = "https://wkrdekhpguiqskokfrtq.supabase.co";
const publishableKey = "sb_publishable_MPQajli6me9ctyOHtvpi-Q_orQWXRlk";

const supabaseClient = window.supabase.createClient(projectUrl, publishableKey);

const apiBase = window.location.port === "5500"
  ? "http://127.0.0.1:3000"
  : "";

function fetchDeveloperSites(session, endpoint = "/api/sites") {
  return fetch(`${apiBase}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${session.access_token}`
    }
  });
}

async function deleteItem(endpoint, question) {
  if (!confirm(question)) {
    return false;
  }

  try {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
      window.location.replace("index.html");
      return false;
    }

    const response = await fetch(`${apiBase}${endpoint}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${data.session.access_token}`
      }
    });

    if (!response.ok) {
      const result = await response.json();
      alert(result.error || "Помилка видалення.");
      return false;
    }

    return true;
  } catch {
    alert("Не вдалося підключитися до сервера.");
    return false;
  }
}