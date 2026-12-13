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