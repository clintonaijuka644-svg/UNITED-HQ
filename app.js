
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

// ==========================================
// UNITED HQ — FIXTURES ENGINE
// ==========================================

async function loadUnitedFixtures() {
  const container = document.getElementById("fixtures-container");

  if (!container) return;

  try {
    const response = await fetch(
      "https://qmhhiggazbfekxspcogt.supabase.co/functions/v1/united-fixtures"
    );

    if (!response.ok) {
      throw new Error("Unable to fetch fixtures.");
    }

    const data = await response.json();
    const matches = data.matches || [];

    if (!matches.length) {
      container.innerHTML = `
        <div class="empty-state">
          <p>No fixtures available.</p>
        </div>
      `;
      return;
    }

    matches.sort((a, b) => new Date(a.date) - new Date(b.date));

    container.innerHTML = matches.map(match => {
      const date = new Date(match.date);

      const matchDate = date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });

      const matchTime = date.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Africa/Kampala"
      });

      const finished = match.status === "FINISHED";
      const live = ["IN_PLAY", "PAUSED", "LIVE"].includes(match.status);

      const homeScore = match.score.home ?? "-";
      const awayScore = match.score.away ?? "-";

      return `
        <div class="fixture-card">

          <div class="fixture-date">
            <span>${matchDate}</span>
            <small>${matchTime} EAT</small>
          </div>

          <div class="fixture-teams">

            <div class="fixture-team">
              <img src="${match.homeTeam.crest || ""}" alt="">
              <span>${match.homeTeam.name}</span>
            </div>

            <div class="fixture-score ${
              live ? "live-score" : ""
            }">
              ${
                finished || live
                  ? `${homeScore} - ${awayScore}`
                  : "VS"
              }
            </div>

            <div class="fixture-team">
              <img src="${match.awayTeam.crest || ""}" alt="">
              <span>${match.awayTeam.name}</span>
            </div>

          </div>

          <div class="fixture-status">
            ${live ? "LIVE" : finished ? "FULL TIME" : "UPCOMING"}
          </div>

        </div>
      `;
    }).join("");

  } catch (error) {
    console.error("Fixtures error:", error);

    container.innerHTML = `
      <div class="empty-state">
        <p>Unable to load fixtures.</p>
        <button onclick="loadUnitedFixtures()">Try again</button>
      </div>
    `;
  }
}

document.addEventListener("DOMContentLoaded", loadUnitedFixtures);

