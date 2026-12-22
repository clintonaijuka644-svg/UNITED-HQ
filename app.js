
document.addEventListener("DOMContentLoaded", () => {
  const links = document.querySelectorAll(".navigation a");

  links.forEach(link => {
    link.addEventListener("click", event => {
      event.preventDefault();

      links.forEach(item => item.classList.remove("active"));
      link.classList.add("active");
    });
  });
});
// ==========================================
// UNITED HQ — LIVE PREMIER LEAGUE DATA
// ==========================================

const UNITED_API =
  "https://qmhhiggazbfekxspcogt.supabase.co/functions/v1/united-football";

async function loadUnitedFootballData() {
  const tableContainer = document.getElementById("league-table-container");

  try {
    const response = await fetch(UNITED_API);

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    const table = data.standings?.[0]?.table || [];

    if (!table.length) {
      throw new Error("No league standings received.");
    }

    const united = table.find(
      club => club.team.id === 66
    );

    if (!united) {
      throw new Error("Manchester United not found.");
    }

    // Update Manchester United statistics
    document.getElementById("mu-played").textContent =
      united.playedGames;

    document.getElementById("mu-wins").textContent =
      united.won;

    document.getElementById("mu-goals").textContent =
      united.goalsFor;

    document.getElementById("mu-points").textContent =
      united.points;

    // Build the league table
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
              <img src="${club.team.crest}"
                   alt=""
                   loading="lazy">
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
        ${data.competition.name} · Matchday ${data.season.currentMatchday}
      </p>
    `;

  } catch (error) {
    console.error("UNITED HQ:", error);

    tableContainer.innerHTML = `
      <div class="empty-state">
        <p>Unable to load league standings.</p>
        <button onclick="loadUnitedFootballData()">
          Try again
        </button>
      </div>
    `;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadUnitedFootballData();
});
