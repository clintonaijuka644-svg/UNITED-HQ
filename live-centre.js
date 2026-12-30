
/* ==========================================
   UNITED HQ — LIVE CENTRE
   Complete replacement
========================================== */

(() => {
  "use strict";

  const API =
    "https://qmhhiggazbfekxspcogt.supabase.co/functions/v1/united-fixtures";

  const SPORTAPI_EVENTS_API =
    "https://qmhhiggazbfekxspcogt.supabase.co/functions/v1/sportapi-match-test";

  const SPORTAPI_MATCH_ID = 19444062;

  const $ = id => document.getElementById(id);

  const LIVE_STATUSES = [
    "IN_PLAY",
    "INPLAY",
    "LIVE",
    "PAUSED",
    "HALF_TIME",
    "HALFTIME",
    "HT",
    "1H",
    "2H",
    "FIRST_HALF",
    "SECOND_HALF",
    "EXTRA_TIME",
    "EXTRA_TIME_BREAK",
    "PENALTY_SHOOTOUT",
    "PENALTIES"
  ];

  const FINISHED_STATUSES = [
    "FINISHED",
    "FT",
    "AET",
    "PEN",
    "CANCELLED",
    "POSTPONED",
    "AWARDED",
    "SUSPENDED",
    "ABANDONED"
  ];

  let loading = false;
  let eventsRequestInFlight = false;
  let lastEventsFetch = 0;
  let finishedEventsFetched = false;
  let activeEventMatchKey = "";

  const timeOptions = {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Kampala"
  };

  /* ==========================================
     BASIC HELPERS
  ========================================== */

  function set(id, value) {
    const element = $(id);
    if (element) element.textContent = value ?? "—";
  }

  function rawStatus(match) {
    return String(
      match?.status ||
      match?.statusShort ||
      match?.fixture?.status?.short ||
      match?.fixture?.status?.long ||
      ""
    )
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, "_");
  }

  function isFinished(match) {
    return FINISHED_STATUSES.includes(rawStatus(match));
  }

  function isLive(match) {
    const status = rawStatus(match);

    if (LIVE_STATUSES.includes(status)) return true;

    if (
      status.includes("IN_PLAY") ||
      status.includes("INPLAY") ||
      status.includes("EXTRA_TIME") ||
      status.includes("PENALTY")
    ) {
      return true;
    }

    const suppliedMinute =
      match?.minute ??
      match?.elapsed ??
      match?.clock?.minute ??
      match?.fixture?.status?.elapsed;

    if (
      suppliedMinute !== null &&
      suppliedMinute !== undefined &&
      !isFinished(match)
    ) {
      return true;
    }

    // Fallback for a delayed provider status update.
    const kickoff = new Date(match.date).getTime();
    const now = Date.now();

    return (
      Number.isFinite(kickoff) &&
      kickoff <= now &&
      now - kickoff <= 3 * 60 * 60 * 1000 &&
      !FINISHED_STATUSES.includes(status)
    );
  }

  function statusName(status) {
    const value = String(status || "").toUpperCase();

    if (LIVE_STATUSES.includes(value)) {
      if (value.includes("PENALTY")) return "PENALTIES";
      if (value.includes("EXTRA")) return "EXTRA TIME";

      if (
        value === "PAUSED" ||
        value === "HALF_TIME" ||
        value === "HALFTIME" ||
        value === "HT"
      ) {
        return "HALF-TIME";
      }

      return "LIVE";
    }

    if (
      value === "FINISHED" ||
      value === "FT"
    ) {
      return "FULL-TIME";
    }

    if (
      value === "SCHEDULED" ||
      value === "TIMED"
    ) {
      return "UPCOMING";
    }

    return value.replaceAll("_", " ") || "UNAVAILABLE";
  }

  function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleDateString("en-UG", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Africa/Kampala"
    });
  }

  function formatTime(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Time unavailable";
    }

    return date.toLocaleTimeString(
      "en-UG",
      timeOptions
    ) + " EAT";
  }

  function setCrest(id, url) {
    const img = $(id);
    if (!img) return;

    img.hidden = !url;
    img.src = url || "";

    img.onerror = () => {
      img.hidden = true;
    };
  }

  function getScore(match) {
    const score = match.score || {};

    if (
      score.home == null ||
      score.away == null
    ) {
      return "— : —";
    }

    return `${score.home} : ${score.away}`;
  }

  /* ==========================================
     LIVE MATCH CLOCK
  ========================================== */

  function getMatchMinute(match) {
    const candidates = [
      match.minute,
      match.elapsed,
      match.clock?.minute,
      match.fixture?.status?.elapsed,
      match.status?.elapsed
    ];

    for (const value of candidates) {
      if (
        value !== null &&
        value !== undefined &&
        value !== ""
      ) {
        const number = Number(value);

        if (Number.isFinite(number)) {
          return number;
        }
      }
    }

    // Estimated minute if the provider omits it.
    const kickoff = new Date(match.date).getTime();

    if (!Number.isFinite(kickoff)) return null;

    const elapsed = Math.floor(
      (Date.now() - kickoff) / 60000
    );

    if (elapsed >= 0 && elapsed <= 130) {
      return elapsed;
    }

    return null;
  }

  function renderClock(match, live, finished) {
    const clock = $("live-clock");
    if (!clock) return;

    clock.classList.remove("clock-live");

    if (live) {
      const minute = getMatchMinute(match);

      const injury =
        match.injuryTime ??
        match.clock?.injuryTime ??
        null;

      clock.classList.add("clock-live");

      clock.textContent =
        minute !== null
          ? `${minute}'${injury != null ? ` +${injury}` : ""}`
          : "LIVE";

      return;
    }

    if (finished) {
      clock.textContent = "FULL TIME";
      return;
    }

    clock.textContent = "KICK-OFF SCHEDULED";
  }

  /* ==========================================
     MATCH EVENTS
  ========================================== */

  function isUnitedForestMatch(match) {
    const home = (
      match.homeTeam?.name || ""
    ).toLowerCase();

    const away = (
      match.awayTeam?.name || ""
    ).toLowerCase();

    const isUnited = name =>
      name.includes("manchester united") ||
      name === "man united";

    const isNottingham = name =>
      name.includes("nottingham");

    return (
      (isUnited(home) && isNottingham(away)) ||
      (isNottingham(home) && isUnited(away))
    );
  }

  function showTimelineMessage(
    message,
    icon = "fa-clock"
  ) {
    const timeline = $("live-timeline");
    if (!timeline) return;

    timeline.replaceChildren();

    const empty = document.createElement("div");
    empty.className = "live-empty";

    const symbol = document.createElement("i");
    symbol.className = "fa-solid " + icon;

    const paragraph = document.createElement("p");
    paragraph.textContent = message;

    empty.append(symbol, paragraph);
    timeline.append(empty);
  }

  function eventIcon(type) {
    const value = String(type || "").toLowerCase();

    if (value.includes("goal")) return "fa-futbol";
    if (value.includes("yellow")) return "fa-square";
    if (value.includes("red")) return "fa-square";

    if (value.includes("substitution")) {
      return "fa-arrow-right-arrow-left";
    }

    return "fa-circle-info";
  }

  function eventTitle(type) {
    const value = String(type || "").toLowerCase();

    if (value.includes("goal")) return "GOAL";
    if (value.includes("yellow")) return "YELLOW CARD";
    if (value.includes("red")) return "RED CARD";

    if (value.includes("substitution")) {
      return "SUBSTITUTION";
    }

    return value.replaceAll("_", " ").toUpperCase()
      || "MATCH EVENT";
  }

  function renderEvents(events) {
    const timeline = $("live-timeline");
    if (!timeline) return;

    if (!Array.isArray(events) || events.length === 0) {
      showTimelineMessage(
        "No match events have been supplied yet.",
        "fa-clock"
      );
      return;
    }

    timeline.replaceChildren();

    [...events].reverse().forEach(item => {
      const row = document.createElement("div");
      row.className = "live-event";

      const icon = document.createElement("i");
      icon.className =
        "fa-solid " + eventIcon(item.event_type);

      const details = document.createElement("div");
      details.className = "live-event-details";

      const heading = document.createElement("strong");
      heading.textContent = eventTitle(item.event_type);

      const player = document.createElement("p");
      player.textContent =
        item.player_name || "Player unavailable";

      const extra = document.createElement("small");

      const side = item.team_side
        ? String(item.team_side).toUpperCase()
        : "";

      extra.textContent = [
        side,
        item.extra_info || ""
      ].filter(Boolean).join(" · ");

      const minute = document.createElement("span");
      minute.className = "live-event-minute";
      minute.textContent = item.minute || "";

      details.append(heading, player);

      if (extra.textContent) {
        details.append(extra);
      }

      row.append(icon, details, minute);
      timeline.append(row);
    });
  }

  async function loadMatchEvents(match) {
    if (!isUnitedForestMatch(match)) {
      showTimelineMessage(
        "Match events for this fixture are not connected yet.",
        "fa-clock"
      );
      return;
    }

    const live = isLive(match);
    const finished = isFinished(match);

    const matchKey = String(
      match.id || match.date || "united-forest"
    );

    if (activeEventMatchKey !== matchKey) {
      activeEventMatchKey = matchKey;
      lastEventsFetch = 0;
      finishedEventsFetched = false;
    }

    if (!live && !finished) {
      showTimelineMessage(
        "Match events will appear when the match begins.",
        "fa-clock"
      );
      return;
    }

    if (eventsRequestInFlight) return;
    if (finished && finishedEventsFetched) return;

    if (
      live &&
      Date.now() - lastEventsFetch < 55000
    ) {
      return;
    }

    eventsRequestInFlight = true;
    lastEventsFetch = Date.now();

    showTimelineMessage(
      "Loading match events…",
      "fa-spinner"
    );

    try {
      if (!window.uhqSupabase?.auth) {
        throw new Error("Supabase session unavailable.");
      }

      const sessionResult =
        await window.uhqSupabase.auth.getSession();

      const session = sessionResult.data?.session;

      if (!session) {
        throw new Error("Please sign in to load match events.");
      }

      const response = await fetch(
        SPORTAPI_EVENTS_API +
          "?matchId=" + SPORTAPI_MATCH_ID,
        {
          method: "GET",
          cache: "no-store",
          headers: {
            "Authorization":
              "Bearer " + session.access_token,
            "apikey":
              "sb_publishable_1fyQLrapatb2aoIUAbgNyw_SdNr3Bl2"
          }
        }
      );

      if (!response.ok) {
        throw new Error(
          "Events service returned " + response.status
        );
      }

      const payload = await response.json();

      if (!payload.success) {
        throw new Error(
          payload.error || "Events feed unavailable"
        );
      }

      renderEvents(payload.events || []);

      if (finished) {
        finishedEventsFetched = true;
      }

    } catch (error) {
      console.error(
        "UNITED HQ match events:",
        error
      );

      showTimelineMessage(
        "Match events could not be loaded. The scoreboard remains available.",
        "fa-circle-exclamation"
      );

    } finally {
      eventsRequestInFlight = false;
    }
  }

  /* ==========================================
     MAIN SCOREBOARD
  ========================================== */

  function renderMain(match) {
    const home = match.homeTeam || {};
    const away = match.awayTeam || {};

    const homeIsUnited =
      Number(home.id) === 66 ||
      String(home.name || "")
        .toLowerCase()
        .includes("manchester united");

    const live = isLive(match);
    const finished = isFinished(match);

    setCrest(
      "live-home-crest",
      home.crest ||
        (homeIsUnited
          ? "https://crests.football-data.org/66.png"
          : "")
    );

    setCrest(
      "live-away-crest",
      away.crest ||
        (!homeIsUnited
          ? "https://crests.football-data.org/66.png"
          : "")
    );

    set("live-home-name", home.name || "Home team");
    set("live-away-name", away.name || "Away team");

    set(
      "live-home-label",
      homeIsUnited ? "HOME" : "AWAY"
    );

    set(
      "live-away-label",
      homeIsUnited ? "AWAY" : "HOME"
    );

    set("live-score", getScore(match));

    // Correct location for the live clock.
    renderClock(match, live, finished);

    set(
      "live-competition",
      match.competition || "Manchester United fixture"
    );

    set("live-date", formatDate(match.date));
    set("live-time", formatTime(match.date));

    set(
      "live-venue",
      match.venue ||
        (homeIsUnited
          ? "Old Trafford"
          : "Venue unavailable")
    );

    set(
      "live-state",
      live
        ? "LIVE NOW"
        : finished
          ? "LATEST RESULT"
          : "NEXT MATCH"
    );

    set(
      "timeline-label",
      live ? "LIVE MATCH" : "MATCH EVENTS"
    );

    set(
      "live-detail-status",
      live ? "LIVE" : statusName(rawStatus(match))
    );

    set(
      "live-detail-round",
      match.matchday != null
        ? "Matchday " + match.matchday
        : "—"
    );

    set("live-detail-home", home.name || "—");
    set("live-detail-away", away.name || "—");
    set("live-detail-comp", match.competition || "—");

    loadMatchEvents(match);
  }

  /* ==========================================
     FIXTURE LIST ROWS
  ========================================== */

  function matchRow(match) {
    const home = match.homeTeam || {};
    const away = match.awayTeam || {};

    const date = new Date(match.date);

    const dateText = Number.isNaN(date.getTime())
      ? "—"
      : date.toLocaleDateString("en-UG", {
          day: "2-digit",
          month: "short",
          timeZone: "Africa/Kampala"
        });

    const live = isLive(match);
    const finished = isFinished(match);

    const score =
      live || finished ? getScore(match) : "VS";

    const row = document.createElement("div");
    row.className = "live-row";

    if (match.id != null) {
      row.setAttribute("role", "link");
      row.setAttribute("tabindex", "0");

      row.setAttribute(
        "aria-label",
        `Open ${home.name || "home team"} versus ${away.name || "away team"} in Match Centre`
      );

      row.title = "Open match details";

      const openMatch = () => {
        window.location.href =
          "match-centre.html?match=" +
          encodeURIComponent(match.id);
      };

      row.addEventListener("click", openMatch);

      row.addEventListener("keydown", event => {
        if (
          event.key === "Enter" ||
          event.key === " "
        ) {
          event.preventDefault();
          openMatch();
        }
      });
    }

    const dateEl = document.createElement("span");
    dateEl.textContent =
      dateText + " · " +
      (live ? "LIVE NOW" : statusName(rawStatus(match)));

    const teams = document.createElement("span");
    teams.className = "live-teams";

    const homeName = document.createElement("span");
    homeName.textContent =
      home.shortName || home.name || "Home";

    const scoreEl = document.createElement("strong");
    scoreEl.textContent = score;

    const awayName = document.createElement("span");
    awayName.textContent =
      away.shortName || away.name || "Away";

    teams.append(homeName, scoreEl, awayName);

    const competition = document.createElement("span");
    competition.textContent = match.competition || "";

    row.append(dateEl, teams, competition);

    return row;
  }

  function renderList(
    id,
    matches,
    emptyMessage,
    icon
  ) {
    const container = $(id);
    if (!container) return;

    container.replaceChildren();

    if (!matches.length) {
      const empty = document.createElement("div");
      empty.className = "live-empty";

      const symbol = document.createElement("i");
      symbol.className = "fa-solid " + icon;

      const message = document.createElement("p");
      message.textContent = emptyMessage;

      empty.append(symbol, message);
      container.append(empty);
      return;
    }

    matches.forEach(match => {
      container.append(matchRow(match));
    });
  }

  /* ==========================================
     EMPTY STATE
  ========================================== */

  function renderEmpty(message) {
    set("live-home-name", "Manchester United");
    set("live-away-name", "No opponent");
    set("live-score", "— : —");
    set("live-clock", "NO MATCH IN PROGRESS");
    set("live-state", "NO LIVE MATCH");
    set("live-competition", "MATCHDAY CENTRE");
    set("live-date", "—");
    set("live-time", "—");
    set("live-venue", "—");

    $("live-clock")?.classList.remove("clock-live");

    setCrest(
      "live-home-crest",
      "https://crests.football-data.org/66.png"
    );

    setCrest("live-away-crest", "");

    showTimelineMessage(
      message,
      "fa-calendar-days"
    );
  }

  /* ==========================================
     LOAD LIVE CENTRE
  ========================================== */

  async function loadLiveCentre() {
    if (loading) return;

    loading = true;

    const button = $("live-refresh");
    if (button) button.disabled = true;

    try {
      const response = await fetch(API, {
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error(
          "Fixtures service returned " + response.status
        );
      }

      const payload = await response.json();

      const matches = (payload.matches || [])
        .filter(match => match && match.date)
        .sort(
          (a, b) =>
            new Date(a.date) - new Date(b.date)
        );

      const liveMatches = matches.filter(isLive);

      const upcoming = matches.filter(match =>
        !isFinished(match) &&
        !isLive(match) &&
        new Date(match.date).getTime() >= Date.now()
      );

      const completed = matches
        .filter(isFinished)
        .sort(
          (a, b) =>
            new Date(b.date) - new Date(a.date)
        );

      // Live match first, then next fixture, then latest result.
      const mainMatch =
        liveMatches[0] ||
        upcoming[0] ||
        completed[0];

      if (mainMatch) {
        renderMain(mainMatch);
      } else {
        renderEmpty(
          "No live match or fixture is currently available."
        );
      }

      renderList(
        "live-upcoming",
        upcoming.slice(0, 3),
        "No upcoming fixtures are currently listed.",
        "fa-calendar-check"
      );

      renderList(
        "live-latest",
        completed.slice(0, 3),
        "No completed result is available yet.",
        "fa-flag-checkered"
      );

      set("live-detail-season", "2026/27");

      console.log("UNITED HQ match selection:", {
        live: liveMatches.map(match => ({
          home: match.homeTeam?.name,
          away: match.awayTeam?.name,
          status: rawStatus(match),
          date: match.date,
          minute: getMatchMinute(match)
        })),

        selected: mainMatch
          ? {
              home: mainMatch.homeTeam?.name,
              away: mainMatch.awayTeam?.name,
              status: rawStatus(mainMatch),
              date: mainMatch.date
            }
          : null
      });

    } catch (error) {
      console.error(
        "UNITED HQ Live Centre:",
        error
      );

      renderEmpty(
        "Match inf
