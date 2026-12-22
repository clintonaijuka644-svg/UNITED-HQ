
// =====================================
// UNITED HQ - MATCH CENTRE ENGINE
// =====================================

async function loadMatchCentre() {
  const homeName = document.getElementById("mc-home-name");

  if (!homeName) return;

  const setText = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  };

  const setImage = (id, url, fallback) => {
    const element = document.getElementById(id);
    if (!element) return;

    element.src = url || fallback;
  };

  try {
    const response = await fetch(
      "https://qmhhiggazbfekxspcogt.supabase.co/functions/v1/united-fixtures"
    );

    if (!response.ok) {
      throw new Error("Unable to load match data.");
    }

    const data = await response.json();
    const now = new Date();
const matches = data.matches || [];

const requestedMatchId = new URLSearchParams(
  window.location.search
).get("match");

const match = requestedMatchId
  ? matches.find(item => String(item.id) === requestedMatchId)
  : matches
      .filter(item =>
        !["FINISHED", "CANCELLED", "POSTPONED"].includes(item.status) &&
        new Date(item.date) >= now
      )
      .sort((a, b) => new Date(a.date) - new Date(b.date))[0];

    if (!match) {
      setText("mc-status", "NO FIXTURE");
      setText("mc-score", "--");
      setText("mc-kickoff", "No upcoming fixture available");
      setText("mc-home-name", "Manchester United");
      setText("mc-away-name", "No opponent");
      setText("mc-date", "Not available");
      setText("mc-time", "Not available");
      setText("mc-venue", "Not available");
      return;
    }

    const isUnitedHome = match.homeTeam.id === 66;
    const home = match.homeTeam;
    const away = match.awayTeam;

    setText("mc-home-name", home.name);
    setText("mc-away-name", away.name);

    setImage(
      "mc-home-crest",
      home.crest,
      "https://crests.football-data.org/66.png"
    );

    setImage(
      "mc-away-crest",
      away.crest,
      ""
    );

    setText("mc-home-label", isUnitedHome ? "HOME" : "AWAY");
    setText("mc-away-label", isUnitedHome ? "AWAY" : "HOME");

    setText("mc-competition", match.competition || "Premier League");
    setText("mc-detail-competition", match.competition || "Premier League");
    setText("mc-matchday", match.matchday || "--");

    const date = new Date(match.date);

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

    setText("mc-date", dateText);
    setText("mc-time", timeText + " EAT");
    setText("mc-kickoff", dateText + " · " + timeText + " EAT");
    const venue = match.venue ||
  (isUnitedHome ? "Old Trafford" : "Venue information unavailable");

setText("mc-venue", venue);

    const statusLabels = {
      SCHEDULED: "UPCOMING",
      TIMED: "UPCOMING",
      IN_PLAY: "LIVE",
      PAUSED: "HALF-TIME",
      FINISHED: "FULL-TIME"
    };

    const status = statusLabels[match.status] || match.status || "UPCOMING";

    setText("mc-status", status);
    setText("mc-detail-status", status);

    const score = match.score || {};

    if (score.home !== null && score.home !== undefined &&
        score.away !== null && score.away !== undefined) {
      setText("mc-score", `${score.home} - ${score.away}`);
    } else {
      setText("mc-score", "VS");
    }

  } catch (error) {
    console.error("Match Centre error:", error);
    setText("mc-status", "ERROR");
    setText("mc-kickoff", "Unable to load match information.");
    setText("mc-venue", "Unavailable");
  }
}

document.addEventListener("DOMContentLoaded", loadMatchCentre);
