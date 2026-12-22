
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
