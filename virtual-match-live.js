
/* UNITED HQ — LIVE TACTICAL DATA */
(() => {
  "use strict";

  const FIXTURES_API =
    "https://qmhhiggazbfekxspcogt.supabase.co/functions/v1/united-fixtures";

  const EVENTS_API =
    "https://qmhhiggazbfekxspcogt.supabase.co/functions/v1/sportapi-match-test";

  const EVENTS_MATCH_ID = 19444062;
  const API_KEY = "sb_publishable_1fyQLrapatb2aoIUAbgNyw_SdNr3Bl2";

  let eventsBusy = false;
  let lastEventsAt = 0;
  let finishedEventsFetched = false;

  const view = () => window.UHQMatchView;

  function statusLabel(status) {
    const labels = {
      IN_PLAY: "LIVE",
      LIVE: "LIVE",
      PAUSED: "HALF-TIME",
      FINISHED: "FULL-TIME",
      SCHEDULED: "UPCOMING",
      TIMED: "UPCOMING",
      POSTPONED: "POSTPONED",
      CANCELLED: "CANCELLED",
      SUSPENDED: "SUSPENDED"
    };

    return labels[String(status || "").toUpperCase()] ||
      String(status || "STATUS UNAVAILABLE").replaceAll("_", " ");
  }

  function isUnitedForest(match) {
    const home = String(match.homeTeam?.name || "").toLowerCase();
    const away = String(match.awayTeam?.name || "").toLowerCase();

    const united = name =>
      name.includes("manchester united") || name === "man united";

    const forest = name => name.includes("nottingham forest");

    return (united(home) && forest(away)) ||
      (forest(home) && united(away));
  }

  function chooseMatch(matches) {
    const valid = matches.filter(match =>
      match && match.homeTeam && match.awayTeam
    );

    const unitedMatches = valid.filter(match => {
      const names = [
        String(match.homeTeam?.name || "").toLowerCase(),
        String(match.awayTeam?.name || "").toLowerCase()
      ];

      return names.some(name =>
        name.includes("manchester united") || name === "man united"
      );
    });

    const live = unitedMatches.find(match =>
      ["IN_PLAY", "LIVE", "PAUSED"].includes(
        String(match.status).toUpperCase()
      )
    );

    if (live) return live;

    const now = Date.now();

    const upcoming = unitedMatches
      .filter(match =>
        !["FINISHED", "CANCELLED", "POSTPONED"].includes(
          String(match.status).toUpperCase()
        ) &&
        new Date(match.date).getTime() >= now
      )
      .sort((a, b) =>
        new Date(a.date) - new Date(b.date)
      )[0];

    if (upcoming) return upcoming;

    return unitedMatches
      .filter(match =>
        String(match.status).toUpperCase() === "FINISHED"
      )
      .sort((a, b) =>
        new Date(b.date) - new Date(a.date)
      )[0] || null;
  }

  async function loadEvents(match) {
    if (!isUnitedForest(match)) return;

    const status = String(match.status || "").toUpperCase();
    const live = ["IN_PLAY", "LIVE", "PAUSED"].includes(status);
    const finished = status === "FINISHED";

    if (!live && !finished) return;
    if (eventsBusy || (finished && finishedEventsFetched)) return;
    if (live && Date.now() - lastEventsAt < 55000) return;

    eventsBusy = true;
    lastEventsAt = Date.now();

    try {
      const client = window.uhqSupabase;

      if (!client?.auth?.getSession) {
        throw new Error("Sign-in is required to load match events.");
      }

      const sessionResult = await client.auth.getSession();
      const session = sessionResult?.data?.session;

      if (!session?.access_token) {
        throw new Error("Sign in to UNITED HQ to load match events.");
      }

      const response = await fetch(
        EVENTS_API + "?matchId=" + encodeURIComponent(EVENTS_MATCH_ID),
        {
          method: "GET",
          cache: "no-store",
          headers: {
            "Authorization": "Bearer " + session.access_token,
            "apikey": API_KEY
          }
        }
      );

      if (!response.ok) {
        throw new Error("Match events service returned " + response.status);
      }

      const payload = await response.json();

      if (!payload.success) {
        throw new Error(payload.error || "Match events are unavailable.");
      }

      const events = Array.isArray(payload.events) ? payload.events : [];
      const latest = events.length ? events[events.length - 1] : null;

      if (latest && view()) {
        const minute = latest.minute
          ? String(latest.minute) + "'"
          : "";

        const type = String(latest.event_type || "MATCH EVENT")
          .replaceAll("_", " ")
          .toUpperCase();

        const player = latest.player_name || "Player not supplied";
        const side = latest.team_side ? " · " + latest.team_side : "";
        const extra = latest.extra_info ? " · " + latest.extra_info : "";

        view().update({
          status: "MATCH EVENTS",
          message: [minute, type, player].filter(Boolean).join(" · ") +
            side + extra
        });
      } else if (view()) {
        view().update({
          message: "Event feed connected. No match events supplied yet."
        });
      }

      if (finished) finishedEventsFetched = true;

    } catch (error) {
      console.warn("UNITED HQ tactical events:", error);

      if (view()) {
        view().update({
          message: "Live score is available. Match events could not be loaded."
        });
      }

    } finally {
      eventsBusy = false;
    }
  }

  async function refresh() {
    if (!view()) return;

    try {
      const response = await fetch(FIXTURES_API, {
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error("Fixtures service returned " + response.status);
      }

      const payload = await response.json();
      const matches = Array.isArray(payload.matches)
        ? payload.matches
        : [];

      const match = chooseMatch(matches);

      if (!match) {
        view().update({
          status: "NO UNITED FIXTURE",
          message: "No Manchester United match is currently available."
        });
        return;
      }

      const home = match.homeTeam?.name || "Home";
      const away = match.awayTeam?.name || "Away";
      const score = match.score || {};

      const scoreText =
        score.home != null && score.away != null
          ? score.home + " : " + score.away
          : "— : —";

      const status = statusLabel(match.status);

      const dateText = match.date
        ? new Date(match.date).toLocaleString("en-UG", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Africa/Kampala"
          }) + " EAT"
        : "Match time unavailable";

      const live = ["IN_PLAY", "LIVE", "PAUSED"].includes(
        String(match.status).toUpperCase()
      );

      view().update({
        homeName: home,
        awayName: away,
        homeBadge: match.homeTeam?.crest,
awayBadge: match.awayTeam?.crest,
        score: scoreText,
        clock: status,
        status: status,
        message: live
          ? "Live fixture data connected. Player tracking is not supplied by this feed."
          : dateText + " · Player tracking is not supplied by this feed."
      });

      loadEvents(match);

    } catch (error) {
      console.error("UNITED HQ tactical fixtures:", error);

      view().update({
        status: "DATA UNAVAILABLE",
        message: "Could not refresh the fixtures feed. Check your connection."
      });
    }
  }

  function start() {
    if (!view()) {
      window.setTimeout(start, 150);
      return;
    }

    refresh();
    window.setInterval(refresh, 30000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, {
      once: true
    });
  } else {
    start();
  }
})();
