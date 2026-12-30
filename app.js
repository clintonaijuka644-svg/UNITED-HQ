
// ==========================================
// UNITED HQ — FOOTBALL DATA ENGINE
// ==========================================

const UNITED_API =
  "https://qmhhiggazbfekxspcogt.supabase.co/functions/v1/united-football";

async function loadUnitedFootballData() {
  try {
    const response = await fetch(UNITED_API);

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    const table = data.standings?.[0]?.table || [];

    if (!table.length) {
      throw new Error("No standings received.");
    }

    const united = table.find(club => club.team.id === 66);

    if (!united) {
      throw new Error("Manchester United not found.");
    }

    // Update statistics wherever those elements exist
    const update = (id, value) => {
      const element = document.getElementById(id);
      if (element) element.textContent = value;
    };

    update("mu-played", united.playedGames);
    update("mu-wins", united.won);
    update("mu-goals", united.goalsFor);
    update("mu-points", united.points);

    // Homepage position summary
    update("mu-position", united.position);
    update("mu-position-points", `${united.points} points`);

    update(
      "mu-position-record",
      `${united.won}W · ${united.draw}D · ${united.lost}L`
    );

    // Only build the full table if this page has its container
    const tableContainer =
      document.getElementById("league-table-container");

    if (!tableContainer) return;

    tableContainer.innerHTML = `
      <div class="live-table">
        <div class="live-table-heading">
          <span>CLUB</span>
          <span>P</span>
          <span>W</span>
          <span>D</span>
          <span>L</span>
          <span>GD</span>
          <span>PTS</span>
        </div>

        ${table.map(club => `
          <div class="live-table-row ${
            club.team.id === 66 ? "united-row" : ""
          }">
            <div class="club-cell">
              <span class="club-position">${club.position}</span>
              <img
                src="${club.team.crest}"
                alt=""
                loading="lazy"
              >
              <span class="club-name">${club.team.shortName}</span>
            </div>

            <span>${club.playedGames}</span>
            <span>${club.won}</span>
            <span>${club.draw}</span>
            <span>${club.lost}</span>
            <span>${club.goalDifference > 0 ? "+" : ""}${club.goalDifference}</span>
            <strong>${club.points}</strong>
          </div>
        `).join("")}
      </div>

      <p class="table-updated">
        Premier League · Matchday ${data.season.currentMatchday}
      </p>
    `;

  } catch (error) {
    console.error("UNITED HQ data error:", error);

    const container =
      document.getElementById("league-table-container");

    if (container) {
      container.innerHTML = `
        <div class="empty-state">
          <p>Unable to load league standings.</p>
          <button onclick="loadUnitedFootballData()">
            Try again
          </button>
        </div>
      `;
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadUnitedFootballData();
});
/* ==========================================
   UNITED HQ — FIXTURES ENGINE
========================================== */

let unitedMatches = [];
let activeFixtureFilter = "ALL";

async function loadUnitedFixtures() {
  const container = document.getElementById("fixtures-container");
  if (!container) return;

  try {
    const response = await fetch(
      "https://qmhhiggazbfekxspcogt.supabase.co/functions/v1/united-fixtures"
    );

    if (!response.ok) throw new Error("Fixtures unavailable");

    const data = await response.json();
    unitedMatches = data.matches || [];

    unitedMatches.sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );

    renderUnitedFixtures();

  } catch (error) {
    console.error(error);
    container.innerHTML = `
      <div class="empty-state">
        <p>Unable to load fixtures.</p>
        <button onclick="loadUnitedFixtures()">Try again</button>
      </div>
    `;
  }
}

function renderUnitedFixtures() {
  const container = document.getElementById("fixtures-container");
  if (!container) return;

  const matches = unitedMatches.filter(match => {
    if (activeFixtureFilter === "UPCOMING") {
      return !["FINISHED", "CANCELLED", "POSTPONED"].includes(match.status);
    }

    if (activeFixtureFilter === "RESULTS") {
      return match.status === "FINISHED";
    }

    return true;
  });

  if (!matches.length) {
    container.innerHTML = `
      <div class="empty-state">
        <p>No matches in this category.</p>
      </div>
    `;
    return;
  }
container.innerHTML = matches.map(match => {
  const date = new Date(match.date);

  const matchDate = date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Kampala"
  });

  const matchTime = date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Kampala"
  });

  const finished = match.status === "FINISHED";
  const live = ["IN_PLAY", "EXTRA_TIME", "PENALTY_SHOOTOUT", "PAUSED", "LIVE"].includes(match.status);

  return `
    <a href="match-centre.html?match=${encodeURIComponent(match.id)}"
       class="fixture-card"
       style="text-decoration:none;color:inherit;">

      <div class="fixture-date">
        <span>${matchDate}</span>
        <small>${matchTime} EAT</small>
      </div>

      <div class="fixture-teams">
        <div class="fixture-team">
          <img src="${match.homeTeam.crest || ""}" alt="">
          <span>${match.homeTeam.name}</span>
        </div>

        <div class="fixture-score ${live ? "live-score" : ""}">
          ${finished || live
            ? `${match.score.home ?? "-"} - ${match.score.away ?? "-"}`
            : "VS"}
        </div>

        <div class="fixture-team">
          <img src="${match.awayTeam.crest || ""}" alt="">
          <span>${match.awayTeam.name}</span>
        </div>
      </div>
<div class="fixture-status">
  ${["IN_PLAY", "EXTRA_TIME", "PENALTY_SHOOTOUT", "LIVE"].includes(match.status)
    ? (match.minute != null ? `LIVE · ${match.minute}'` : "LIVE")
    : match.status === "PAUSED" ? "HALF TIME"
    : finished ? "FULL TIME" : "UPCOMING"}
  ${match.injuryTime != null && ["IN_PLAY", "EXTRA_TIME"].includes(match.status)
    ? ` +${match.injuryTime}` : ""}
</div>

    </a>
  `;
}).join("");
}
/* Filter buttons */
document.addEventListener("DOMContentLoaded", () => {
  const buttons = document.querySelectorAll(".fixtures-toolbar button");

  buttons.forEach((button, index) => {
    const filters = ["ALL", "UPCOMING", "RESULTS"];

    button.addEventListener("click", () => {
      activeFixtureFilter = filters[index];

      buttons.forEach(btn => btn.classList.remove("active"));
      button.classList.add("active");

      renderUnitedFixtures();
    });
  });

  loadUnitedFixtures();
});
// =====================================
// OVERVIEW - NEXT UPCOMING FIXTURE
// =====================================

async function loadNextUnitedFixture() {
  const opponentName = document.getElementById("next-opponent-name");

  if (!opponentName) return;

  const opponentBadge = document.getElementById("next-opponent-badge");
  const competitionElement = document.getElementById("next-match-competition");
  const dateElement = document.getElementById("next-match-date");
  const statusElement = document.getElementById("next-match-status");
  const viewButton = document.getElementById("view-match-centre");

  try {
    const response = await fetch(
      "https://qmhhiggazbfekxspcogt.supabase.co/functions/v1/united-fixtures"
    );

    if (!response.ok) throw new Error("Fixtures unavailable");

    const data = await response.json();
    const now = new Date();

    const nextMatch = (data.matches || [])
      .filter(match =>
        match.status !== "FINISHED" &&
        match.status !== "CANCELLED" &&
        match.status !== "POSTPONED" &&
        new Date(match.date) >= now
      )
      .sort((a, b) => new Date(a.date) - new Date(b.date))[0];

    if (!nextMatch) {
      opponentName.textContent = "No upcoming match";
      dateElement.textContent = "No scheduled fixture available.";
      return;
    }

    const isHome = nextMatch.homeTeam.id === 66;
    const opponent = isHome ? nextMatch.awayTeam : nextMatch.homeTeam;

    opponentName.textContent = opponent.name;
    opponentBadge.innerHTML = opponent.crest
      ? `<img src="${opponent.crest}" alt="">`
      : "FC";

    if (opponent.crest) {
      opponentBadge.classList.add("has-crest");
    }

    competitionElement.textContent = nextMatch.competition;

    const matchDate = new Date(nextMatch.date);

    const dateText = matchDate.toLocaleDateString("en-UG", {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Africa/Kampala"
    });

    const timeText = matchDate.toLocaleTimeString("en-UG", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Africa/Kampala"
    });

    dateElement.textContent =
      `${isHome ? "HOME" : "AWAY"} · ${dateText} · ${timeText} EAT`;

    statusElement.textContent =
      nextMatch.status === "IN_PLAY" ? "LIVE" : "UPCOMING";
if (viewButton) {
  viewButton.addEventListener("click", () => {
    window.location.href = "match-centre.html";
  });
}

  } catch (error) {
    console.error("Next fixture error:", error);
    opponentName.textContent = "Unavailable";
    dateElement.textContent = "Could not load fixture information.";
  }
}

document.addEventListener("DOMContentLoaded", loadNextUnitedFixture);
