const form = document.querySelector("#login-form");
const message = document.querySelector("#login-message");
const button = form.querySelector('button[type="submit"]');

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;

  button.disabled = true;
  message.textContent = "";

  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      message.textContent = "Не вдалося увійти. Перевір пошту й пароль.";
      return;
    }

const response = await fetchDeveloperSites(data.session);

if (!response.ok) {
  if (response.status === 401 || response.status === 403) {
    await supabaseClient.auth.signOut({ scope: "local" });
  }

  message.textContent = response.status === 403
    ? "Цей акаунт не має доступу до кабінету."
    : "Не вдалося перевірити доступ. Перевір, чи запущений Express.";

  return;
}
    window.location.href = "sites.html";
  } catch {
    message.textContent = "Не вдалося підключитися. Спробуй ще раз.";
  } finally {
    button.disabled = false;
  }
});

button.disabled = false;