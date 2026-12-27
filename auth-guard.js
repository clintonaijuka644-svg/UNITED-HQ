
(async function () {
  const db = window.uhqSupabase;

  if (!db) {
    window.location.replace("account.html");
    return;
  }

  const { data, error } = await db.auth.getSession();

  if (error || !data.session) {
    window.location.replace("account.html");
  }
})();
