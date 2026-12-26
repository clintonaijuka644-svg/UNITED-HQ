/* UNITED HQ — LIVE CENTRE */

(() => {
  const API =
    "https://qmhhiggazbfekxspcogt.supabase.co/functions/v1/united-fixtures";

  const $ = id => document.getElementById(id);

  const LIVE = ["IN_PLAY", "PAUSED", "LIVE"];

  const FINISHED = [
    "FINISHED",
    "CANCELLED",
    "POSTPONED",
    "AWARDED"
  ];

  const timeOptions = {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Kampala"
  };

  function set(id, value) {
    const el = $(id);
    if (el) el.textContent = value ?? "—";
  }

  function statusName(status) {
    return ({
      IN_PLAY: "LIVE",
      PAUSED: "HALF-TIME",
      FINISHED: "FULL-TIME",
      SCHEDULED: "UPCOMING",
      TIMED: "UPCOMING",
      POSTPONED: "POSTPONED",
      CANCELLED: "CANCELLED"
    })[status] || status || "UNAVAILABLE";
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

    return score.home + " : " + score.away;
  }

  function renderMain(match) {
    const home = match.homeTeam || {};
    const away = match.awayTeam || {};

    const homeIsUnited = Number(home.id) === 66;

    const live = LIVE.includes(match.status);
    const finished = match.status === "FINISHED";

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

    set("live-home-label", homeIsUnited ? "HOME" : "AWAY");
    set("live-away-label", homeIsUnited ? "AWAY" : "HOME");

    set("live-score", getScore(match));

    set(
      "live-clock",
      live
        ? statusName(match.status)
        : finished
          ? "FULL TIME"
          : "KICK-OFF SCHEDULED"
    );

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

    set("timeline-label", live ? "LIVE MATCH" : "MATCH EVENTS");

    set("live-detail-status", statusName(match.status));

    set(
      "live-detail-round",
      match.matchday != null
        ? "Matchday " + match.matchday
        : "—"
    );

    set("live-detail-home", home.name || "—");
    set("live-detail-away", away.name || "—");
    set("live-detail-comp", match.competition || "—");

    const timeline = $("live-timeline");

    if (timeline) {
      timeline.innerHTML = `
        <div class="live-empty">
          <i class="fa-solid fa-clock"></i>
          <p>
            ${
              live
                ? "This match is in progress. Detailed match events are not yet supplied by the connected feed."
                : "Goals, cards and substitutions will appear here when the provider supplies them."
            }
          </p>
        </div>
      `;
    }
  }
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

  const score = [
    "FINISHED",
    ...LIVE
  ].includes(match.status)
    ? getScore(match)
    : "VS";

  const row = document.createElement("div");
  row.className = "live-row";

  const hasMatchId = match.id !== undefined && match.id !== null;

  if (hasMatchId) {
    row.setAttribute("role", "link");
    row.setAttribute("tabindex", "0");
    row.setAttribute("aria-label",
      `Open ${home.name || "Home"} versus ${away.name || "Away"} in Match Centre`
    );
    row.title = "Open match details";

    const openMatch = () => {
      window.location.href =
        "match-centre.html?match=" +
        encodeURIComponent(match.id);
    };

    row.addEventListener("click", openMatch);

    row.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openMatch();
      }
    });
  }

  const dateEl = document.createElement("span");
  dateEl.textContent =
    dateText + " · " + statusName(match.status);

  const teams = document.createElement("span");
  teams.className = "live-teams";

  const homeName = document.createElement("span");
  homeName.textContent = home.shortName || home.name || "Home";

  const scoreEl = document.createElement("strong");
  scoreEl.textContent = score;

  const awayName = document.createElement("span");
  awayName.textContent = away.shortName || away.name || "Away";

  teams.append(homeName, scoreEl, awayName);

  const competition = document.createElement("span");
  competition.textContent = match.competition || "";

  row.append(dateEl, teams, competition);

  return row;
}


  function renderList(id, matches, emptyMessage, icon) {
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

    setCrest(
      "live-home-crest",
      "https://crests.football-data.org/66.png"
    );

    setCrest("live-away-crest", "");

    const timeline = $("live-timeline");

    if (timeline) {
      timeline.innerHTML = `
        <div class="live-empty">
          <i class="fa-solid fa-calendar-days"></i>
          <p>${message}</p>
        </div>
      `;
    }
  }

  async function loadLiveCentre() {
    const button = $("live-refresh");

    if (button) button.disabled = true;

    try {
      const response = await fetch(API, {
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error("Fixtures service returned " + response.status);
      }

      const payload = await response.json();

      const matches = (payload.matches || [])
        .filter(match => match && match.date)
        .sort(
          (a, b) =>
            new Date(a.date) - new Date(b.date)
        );

      const now = Date.now();

      const liveMatches = matches.filter(match =>
        LIVE.includes(match.status)
      );

      const upcoming = matches.filter(match =>
        !FINISHED.includes(match.status) &&
        !LIVE.includes(match.status) &&
        new Date(match.date).getTime() >= now
      );

      const completed = matches
        .filter(match => match.status === "FINISHED")
        .sort(
          (a, b) =>
            new Date(b.date) - new Date(a.date)
        );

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

    } catch (error) {
      console.error("UNITED HQ Live Centre:", error);

      renderEmpty(
        "Match information could not be loaded. Check your connection and refresh."
      );

      set("live-state", "DATA UNAVAILABLE");

    } finally {
      if (button) button.disabled = false;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("live-refresh")?.addEventListener(
      "click",
      loadLiveCentre
    );

    loadLiveCentre();

    // Refresh match information every minute.
    setInterval(loadLiveCentre, 60000);
  });

})();
