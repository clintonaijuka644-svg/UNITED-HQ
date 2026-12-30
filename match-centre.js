
// =============================================
// UNITED HQ — MATCH CENTRE + TEAM STATISTICS
// Live match priority + 30-second refresh
// =============================================

const UHQ_FIXTURES_URL =
  "https://qmhhiggazbfekxspcogt.supabase.co/functions/v1/united-fixtures";

const UHQ_STATS_URL =
  "https://qmhhiggazbfekxspcogt.supabase.co/functions/v1/united-match-statistics";

// Cache statistics for 15 minutes
const mcStatsCache = new Map();

function mcText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value ?? "—";
}

function mcImage(id, url, fallback = "") {
  const element = document.getElementById(id);
  if (!element) return;

  element.src = url || fallback;

  element.onerror = () => {
    element.onerror = null;
    element.style.visibility = "hidden";
  };
}

function mcEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function mcValue(value, suffix = "") {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  return `${value}${suffix}`;
}

function mcForm(form) {
  if (!form) {
    return '<span class="mc-no-form">Unavailable</span>';
  }

  return String(form).slice(-5).split("").map(letter => {
    const result = letter.toUpperCase();

    const label = result === "W" ? "Win" :
      result === "D" ? "Draw" :
      result === "L" ? "Loss" : "Unknown";

    return `
      <span class="mc-form-letter mc-form-${result}"
            title="${label}">
        ${mcEscape(result)}
      </span>
    `;
  }).join("");
}

function mcMetric(label, homeValue, awayValue, suffix = "") {
  return `
    <div class="mc-comparison-row">
      <strong>${mcEscape(mcValue(homeValue, suffix))}</strong>
      <span>${mcEscape(label)}</span>
      <strong>${mcEscape(mcValue(awayValue, suffix))}</strong>
    </div>
  `;
}

// =============================================
// TEAM NAME NORMALISATION
// =============================================

function mcNormalizeTeamName(name) {
  const value = String(name || "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

  if (
    value.includes("manchesterunited") ||
    value.includes("manunited") ||
    value.includes("manutd")
  ) {
    return "Manchester United";
  }

  if (value.includes("newcastle")) {
    return "Newcastle United";
  }

  return String(name || "").trim();
}

// =============================================
// LIVE MATCH CLOCK
// =============================================

function mcRenderLiveClock(match) {
  const clock = document.getElementById("mc-live-clock");
  if (!clock) return;

  const status = match.status || "";

  const minute =
    match.minute ??
    match.clock?.minute ??
    null;

  const injury =
    match.injuryTime ??
    match.clock?.injuryTime ??
    null;

  if (
    ["IN_PLAY", "EXTRA_TIME", "PENALTY_SHOOTOUT", "LIVE"].includes(status)
  ) {
    clock.hidden = false;
    clock.className = "mc-live-clock is-live";

    if (minute !== null && minute !== undefined) {
      clock.textContent =
        `LIVE · ${minute}'${injury != null ? ` +${injury}` : ""}`;
    } else {
      clock.textContent = "LIVE · MATCH MINUTE UNAVAILABLE";
    }

  } else if (status === "PAUSED") {
    clock.hidden = false;
    clock.className = "mc-live-clock is-paused";
    clock.textContent = "HALF TIME";

  } else if (status === "FINISHED") {
    clock.hidden = false;
    clock.className = "mc-live-clock is-finished";
    clock.textContent = "FULL TIME";

  } else {
    clock.hidden = true;
    clock.textContent = "";
  }
}

// =============================================
// RENDER TEAM STATISTICS
// =============================================

function mcRenderStatistics(data) {
  const container = document.getElementById("mc-statistics");
  if (!container) return;

  if (!data || !data.success || !data.home || !data.away) {
    container.innerHTML = `
      <div class="mc-stats-message">
        <i class="fa-solid fa-circle-exclamation"></i>
        <p>Team statistics are currently unavailable.</p>
      </div>
    `;
    return;
  }

  const home = data.home;
  const away = data.away;

  const h = home.statistics || {};
  const a = away.statistics || {};

  container.innerHTML = `
    <div class="mc-season-stats">

      <div class="mc-stats-heading">

        <div class="mc-stats-team">
          ${home.logo ? `<img src="${mcEscape(home.logo)}" alt="">` : ""}
          <strong>${mcEscape(home.teamName)}</strong>
        </div>

        <span class="mc-vs-label">VS</span>

        <div class="mc-stats-team">
          ${away.logo ? `<img src="${mcEscape(away.logo)}" alt="">` : ""}
          <strong>${mcEscape(away.teamName)}</strong>
        </div>

      </div>

      <div class="mc-form-section">
        <span class="mc-section-label">LAST FIVE MATCHES</span>

        <div class="mc-form-columns">
          <div>${mcForm(h.form)}</div>
          <div>${mcForm(a.form)}</div>
        </div>

        <small>W = Win · D = Draw · L = Loss</small>
      </div>

      <div class="mc-stats-group">
        <span class="mc-section-label">SEASON RECORD</span>

        ${mcMetric("Played", h.played, a.played)}
        ${mcMetric("Wins", h.wins, a.wins)}
        ${mcMetric("Draws", h.draws, a.draws)}
        ${mcMetric("Losses", h.losses, a.losses)}
        ${mcMetric("Goals scored", h.goalsFor, a.goalsFor)}
        ${mcMetric("Goals conceded", h.goalsAgainst, a.goalsAgainst)}
        ${mcMetric("Goal difference", h.goalDifference, a.goalDifference)}
      </div>

      <div class="mc-stats-group">
        <span class="mc-section-label">ATTACKING</span>

        ${mcMetric("Expected goals (xG)", h.xG, a.xG)}
        ${mcMetric("Goals per match", h.goalsPerMatch, a.goalsPerMatch)}
        ${mcMetric("Total shots", h.shots, a.shots)}
        ${mcMetric("Shots per match", h.shotsPerMatch, a.shotsPerMatch)}
        ${mcMetric("Shots on target", h.shotsOnTarget, a.shotsOnTarget)}
        ${mcMetric("Shot conversion", h.shotConversionRate, a.shotConversionRate, "%")}
        ${mcMetric("Corners per match", h.cornersPerMatch, a.cornersPerMatch)}
      </div>

      <div class="mc-stats-group">
        <span class="mc-section-label">DEFENSIVE</span>

        ${mcMetric("Expected goals against", h.xGA, a.xGA)}
        ${mcMetric("Goals conceded per match", h.goalsConcededPerMatch, a.goalsConcededPerMatch)}
        ${mcMetric("Clean sheets", h.cleanSheets, a.cleanSheets)}
        ${mcMetric("Clean sheet rate", h.cleanSheetPercentage, a.cleanSheetPercentage, "%")}
      </div>

      <div class="mc-stats-group">
        <span class="mc-section-label">MATCH CONTROL</span>

        ${mcMetric("Average possession", h.possession, a.possession, "%")}
        ${mcMetric("Cards", h.cards, a.cards)}
        ${mcMetric("Cards per match", h.cardsPerMatch, a.cardsPerMatch)}
      </div>

      <div class="mc-data-footer">
        ${mcEscape(data.competition)} · ${mcEscape(data.season)}
        <br>
        Season statistics · Not live match statistics
      </div>

    </div>
  `;
}

// =============================================
// LOAD TEAM STATISTICS INDEPENDENTLY
// =============================================

async function mcLoadStatistics(
  homeName,
  awayName,
  competition,
  matchDate
) {
  const container = document.getElementById("mc-statistics");
  if (!container) return;

  const isPremierLeague =
    String(competition || "")
      .toLowerCase()
      .includes("premier league");

  const date = new Date(matchDate);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();

  // July 2026 through June 2027
  const is2026Season =
    (year === 2026 && month >= 6) ||
    (year === 2027 && month <= 5);

  if (!isPremierLeague || !is2026Season) {
    container.innerHTML = `
      <div class="mc-stats-message">
        <i class="fa-solid fa-chart-simple"></i>
        <p>Statistics for this competition or season are not available through this data source.</p>
      </div>
    `;
    return;
  }

  const normalHome = mcNormalizeTeamName(homeName);
  const normalAway = mcNormalizeTeamName(awayName);

  const cacheKey =
    `${normalHome}|${normalAway}|${competition}|${matchDate}`;

  const cached = mcStatsCache.get(cacheKey);

  if (
    cached &&
    Date.now() - cached.savedAt < 15 * 60 * 1000
  ) {
    mcRenderStatistics(cached.data);
    return;
  }

  container.innerHTML = `
    <div class="mc-stats-message">
      <i class="fa-solid fa-spinner fa-spin"></i>
      <p>Loading both teams' season statistics...</p>
    </div>
  `;

  try {
    const params = new URLSearchParams({
      home: normalHome,
      away: normalAway
    });

    const response = await fetch(
      `${UHQ_STATS_URL}?${params.toString()}`
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.error || "Statistics request failed."
      );
    }

    mcStatsCache.set(cacheKey, {
      data: data,
      savedAt: Date.now()
    });

    mcRenderStatistics(data);

  } catch (error) {
    console.error("UNITED HQ statistics error:", error);

    container.innerHTML = `
      <div class="mc-stats-message">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <p>Statistics error: ${mcEscape(error.message)}</p>
        <button type="button" id="mc-retry-stats">
          Try again
        </button>
      </div>
    `;

    const retry = document.getElementById("mc-retry-stats");

    if (retry) {
      retry.addEventListener("click", () => {
        mcLoadStatistics(
          homeName,
          awayName,
          competition,
          matchDate
        );
      });
    }
  }
}

// =============================================
// LOAD MATCH CENTRE FIXTURE
// =============================================

async function loadMatchCentre() {
  if (!document.getElementById("mc-home-name")) return;

  try {
    const response = await fetch(UHQ_FIXTURES_URL);

    if (!response.ok) {
      throw new Error("Unable to load fixtures.");
    }

    const data = await response.json();
    const matches = data.matches || [];
    const now = new Date();

    const requestedMatchId =
      new URLSearchParams(window.location.search)
        .get("match");

    // Prioritize matches currently being played
    const liveStatuses = [
      "IN_PLAY",
      "PAUSED",
      "EXTRA_TIME",
      "PENALTY_SHOOTOUT",
      "LIVE"
    ];

    const liveMatch = matches.find(item =>
      liveStatuses.includes(item.status)
    );

    // Find the next upcoming match
    const upcomingMatch = matches
      .filter(item =>
        ![
          "FINISHED",
          "CANCELLED",
          "POSTPONED",
          ...liveStatuses
        ].includes(item.status) &&
        new Date(item.date) >= now
      )
      .sort((a, b) =>
        new Date(a.date) - new Date(b.date)
      )[0];

    // A direct fixture link takes priority.
    // Otherwise show live match, then next upcoming match.
    const match = requestedMatchId
      ? matches.find(
          item => String(item.id) === requestedMatchId
        )
      : liveMatch || upcomingMatch;

    if (!match) {
      mcText("mc-status", "NO FIXTURE");
      mcText("mc-score", "--");
      mcText("mc-kickoff", "No upcoming fixture available");
      mcText("mc-home-name", "Manchester United");
      mcText("mc-away-name", "No opponent");
      mcText("mc-date", "Not available");
      mcText("mc-time", "Not available");
      mcText("mc-venue", "Not available");

      const clock = document.getElementById("mc-live-clock");
      if (clock) clock.hidden = true;

      const stats = document.getElementById("mc-statistics");

      if (stats) {
        stats.innerHTML =
          "<p>No upcoming fixture available.</p>";
      }

      return;
    }

    const home = match.homeTeam || {};
    const away = match.awayTeam || {};

    const isUnitedHome = Number(home.id) === 66;
    const date = new Date(match.date);

    // Team names
    mcText("mc-home-name", home.name || "Home team");
    mcText("mc-away-name", away.name || "Away team");

    // Team badges
    mcImage(
      "mc-home-crest",
      home.crest,
      isUnitedHome
        ? "https://crests.football-data.org/66.png"
        : ""
    );

    mcImage("mc-away-crest", away.crest);

    mcText(
      "mc-home-label",
      isUnitedHome ? "HOME" : "AWAY"
    );

    mcText(
      "mc-away-label",
      isUnitedHome ? "AWAY" : "HOME"
    );

    // Competition
    const competition =
      match.competition || "Competition unavailable";

    mcText("mc-competition", competition);
    mcText("mc-detail-competition", competition);
    mcText("mc-matchday", match.matchday ?? "--");

    // Date and time in Uganda
    const dateText = date.toLocaleDateString("en-UG", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Africa/Kampala"
    });

    const timeText = date.toLocaleTimeString("en-UG", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Africa/Kampala"
    });

    mcText("mc-date", dateText);
    mcText("mc-time", `${timeText} EAT`);
    mcText(
      "mc-kickoff",
      `${dateText} · ${timeText} EAT`
    );

    // Venue
    const venue = match.venue ||
      (isUnitedHome
        ? "Old Trafford"
        : "Venue information unavailable");

    mcText("mc-venue", venue);

    // Match status labels
    const statusLabels = {
      SCHEDULED: "UPCOMING",
      TIMED: "UPCOMING",
      IN_PLAY: "LIVE",
      LIVE: "LIVE",
      EXTRA_TIME: "LIVE",
      PENALTY_SHOOTOUT: "LIVE",
      PAUSED: "HALF-TIME",
      FINISHED: "FULL-TIME",
      POSTPONED: "POSTPONED",
      CANCELLED: "CANCELLED"
    };

    const status =
      statusLabels[match.status] ||
      match.status ||
      "UPCOMING";

    mcText("mc-status", status);
    mcText("mc-detail-status", status);

    // Live minute display
    mcRenderLiveClock(match);

    // Score
    const score = match.score || {};

    if (score.home != null && score.away != null) {
      mcText(
        "mc-score",
        `${score.home} - ${score.away}`
      );
    } else {
      mcText("mc-score", "VS");
    }

    // Load statistics without delaying fixture display
    mcLoadStatistics(
      home.name,
      away.name,
      competition,
      match.date
    );

  } catch (error) {
    console.error("Match Centre error:", error);

    mcText("mc-status", "ERROR");
    mcText(
      "mc-kickoff",
      "Unable to load match information."
    );
    mcText("mc-venue", "Unavailable");
  }
}

// =============================================
// START MATCH CENTRE
// =============================================

document.addEventListener("DOMContentLoaded", () => {
  loadMatchCentre();

  setInterval(() => {
    loadMatchCentre();
  }, 30000);
});
