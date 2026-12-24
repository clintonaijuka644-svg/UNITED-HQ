
(function () {
  const SUPABASE_URL =
    "https://qmhhiggazbfekxspcogt.supabase.co";

  const SUPABASE_KEY =
    "sb_publishable_1fyQLrapatb2aoIUAbgNyw_SdNr3Bl2";

  async function recordVisit() {
    try {
      if (!window.supabase) return;

      const db = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
      );

      let visitorId = localStorage.getItem("uhq_visitor_id");

      if (!visitorId) {
        visitorId = crypto.randomUUID();
        localStorage.setItem("uhq_visitor_id", visitorId);
      }

      const { data: { user } } = await db.auth.getUser();

      const { error } = await db
        .from("uhq_visitor_events")
        .insert({
          visitor_id: visitorId,
          user_id: user ? user.id : null,
          page_path: location.pathname
        });

      if (error) {
        console.warn("UNITED HQ analytics:", error.message);
      }

    } catch (error) {
      console.warn("Visitor tracking unavailable:", error);
    }
  }

  recordVisit();
})();
