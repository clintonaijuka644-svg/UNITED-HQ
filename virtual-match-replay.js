
/* UNITED HQ — METRICA SAMPLE PASS REPLAY
   Demonstration data only. Not a live Manchester United match.
*/
(() => {
  "use strict";

  const EVENTS_URL =
    "https://raw.githubusercontent.com/metrica-sports/sample-data/master/data/Sample_Game_1/Sample_Game_1_RawEventsData.csv";

  const pitch = document.getElementById("pitch");

  if (!pitch) {
    console.error("UNITED HQ pitch not found.");
    return;
  }

  let passes = [];
  let currentIndex = 0;
  let playing = false;
  let timer = null;

  const style = document.createElement("style");
  style.textContent = `
    .uhq-replay {
      margin-top:12px;
      padding:14px;
      background:#191a1e;
      border:1px solid #34363a;
      border-radius:12px;
    }
    .uhq-replay h3 {
      margin:0 0 7px;
      font-size:13px;
    }
    .uhq-replay p {
      color:#aaa;
      font-size:10px;
      line-height:1.5;
    }
    .uhq-controls {
      display:flex;
      gap:7px;
      flex-wrap:wrap;
      margin:12px 0;
    }
    .uhq-controls button {
      border:1px solid #555;
      background:#292a30;
      color:white;
      padding:10px 14px;
      border-radius:7px;
      font-weight:bold;
      cursor:pointer;
    }
    .uhq-controls button.primary {
      background:#c8102e;
      border-color:#c8102e;
    }
    .uhq-replay input {
      width:100%;
      accent-color:#ff7185;
    }
    .uhq-replay-status {
      color:#ffbd55 !important;
      font-weight:bold;
    }
  `;

  document.head.appendChild(style);

  const panel = document.createElement("section");
  panel.className = "uhq-replay";

  panel.innerHTML = `
    <h3>TACTICAL SAMPLE REPLAY</h3>
    <p>
      Metrica Sports anonymised match data.
      Real recorded passes and event coordinates.
      This is not a live fixture.
    </p>

    <div class="uhq-replay-status" id="uhqReplayStatus">
      Loading sample events...
    </div>

    <div class="uhq-controls">
      <button id="uhqPlay" class="primary">▶ Play</button>
      <button id="uhqPrevious">◀ Previous</button>
      <button id="uhqNext">Next ▶</button>
      <button id="uhqStop">Reset</button>
    </div>

    <input
      id="uhqReplaySlider"
      type="range"
      min="0"
      max="0"
      value="0"
      disabled
    >

    <p id="uhqReplayInfo">Waiting for sample data...</p>
  `;

  const infoGrid = document.querySelector(".info-grid");

  if (infoGrid) {
    infoGrid.after(panel);
  } else {
    pitch.parentElement.after(panel);
  }

  const status = document.getElementById("uhqReplayStatus");
  const info = document.getElementById("uhqReplayInfo");
  const slider = document.getElementById("uhqReplaySlider");
  const playButton = document.getElementById("uhqPlay");

  function parseCSV(text) {
    const rows = [];
    let row = [];
    let value = "";
    let quoted = false;

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const next = text[i + 1];

      if (char === '"' && quoted && next === '"') {
        value += '"';
        i++;
      } else if (char === '"') {
        quoted = !quoted;
      } else if (char === "," && !quoted) {
        row.push(value);
        value = "";
      } else if (
        (char === "\n" || char === "\r") &&
        !quoted
      ) {
        if (char === "\r" && next === "\n") i++;

        row.push(value);
        value = "";

        if (row.some(cell => cell.trim() !== "")) {
          rows.push(row);
        }

        row = [];
      } else {
        value += char;
      }
    }

    row.push(value);

    if (row.some(cell => cell.trim() !== "")) {
      rows.push(row);
    }

    return rows;
  }

  function number(value) {
    const result = Number(value);
    return Number.isFinite(result) ? result : null;
  }

  function stop() {
    playing = false;

    if (timer) {
      clearInterval(timer);
      timer = null;
    }

    playButton.textContent = "▶ Play";
  }

  function getMarker(team, playerName) {
    const match = String(playerName || "").match(/(\d+)/);

    if (!match) return null;

    const number = Number(match[1]);

    if (number < 1 || number > 11) return null;

    const colour = team === "Home" ? "red" : "white";

    return pitch.querySelector(
      `.player.${colour}[data-number="${number}"]`
    );
  }

  function clearReplayNames() {
    pitch.querySelectorAll(".uhq-replay-name").forEach(el => {
      el.remove();
    });

    pitch.querySelectorAll(".player").forEach(player => {
      player.classList.remove("holder");
    });
  }

  function showPlayer(marker, name) {
    if (!marker) return;

    marker.classList.add("holder");

    const label = document.createElement("span");
    label.className = "player-name uhq-replay-name";
    label.textContent = name;

    marker.appendChild(label);
  }

  function showPass(index) {
    if (!passes.length) return;

    currentIndex = Math.max(
      0,
      Math.min(index, passes.length - 1)
    );

    const pass = passes[currentIndex];

    /*
      Metrica coordinates are normalized from 0 to 1.
      The portrait pitch rotates the horizontal field axis.
    */
    const from = {
      x: pass.startY * 100,
      y: pass.startX * 100
    };

    const to = {
      x: pass.endY * 100,
      y: pass.endX * 100
    };

    clearReplayNames();

    const passer = getMarker(pass.team, pass.from);
    const receiver = getMarker(pass.team, pass.to);

    if (passer) {
      passer.style.left = from.x + "%";
      passer.style.top = from.y + "%";
      showPlayer(passer, pass.from);
    }

    if (receiver) {
      receiver.style.left = to.x + "%";
      receiver.style.top = to.y + "%";
    }

    if (window.UHQMatchView) {
      window.UHQMatchView.clearPass();

      window.UHQMatchView.update({
        pass: {
          from,
          to,
          fromName: pass.from,
          toName: pass.to
        }
      });
    }

    showPlayer(receiver, pass.to);

    document.getElementById("possessionName").textContent =
      pass.to || "Player not supplied";

    document.getElementById("possessionDetail").textContent =
      "Sample replay · Receiving player";

    document.getElementById("passDetail").textContent =
      pass.from + " → " + pass.to;

    slider.value = currentIndex;

    info.textContent =
      "Pass " + (currentIndex + 1) +
      " of " + passes.length +
      " · " + pass.time.toFixed(2) +
      " seconds · " + pass.team;

    status.textContent =
      "SAMPLE REPLAY · " + pass.team.toUpperCase();
  }

  function play() {
    if (!passes.length) return;

    if (playing) {
      stop();
      return;
    }

    if (currentIndex >= passes.length - 1) {
      currentIndex = 0;
    }

    playing = true;
    playButton.textContent = "Ⅱ Pause";

    timer = setInterval(() => {
      if (currentIndex >= passes.length - 1) {
        stop();
        return;
      }

      showPass(currentIndex + 1);
    }, 1100);
  }

  document.getElementById("uhqPlay").addEventListener(
    "click",
    play
  );

  document.getElementById("uhqNext").addEventListener(
    "click",
    () => {
      stop();
      showPass(currentIndex + 1);
    }
  );

  document.getElementById("uhqPrevious").addEventListener(
    "click",
    () => {
      stop();
      showPass(currentIndex - 1);
    }
  );

  document.getElementById("uhqStop").addEventListener(
    "click",
    () => {
      stop();
      showPass(0);
    }
  );

  slider.addEventListener("input", () => {
    stop();
    showPass(Number(slider.value));
  });

  async function loadSample() {
    try {
      status.textContent = "Connecting to Metrica sample data...";

      const response = await fetch(EVENTS_URL, {
        cache: "force-cache"
      });

      if (!response.ok) {
        throw new Error("Sample data returned " + response.status);
      }

      const csv = await response.text();
      const rows = parseCSV(csv);

      if (rows.length < 2) {
        throw new Error("No sample events found.");
      }

      const headers = rows[0].map(h => h.trim());

      const column = name => headers.indexOf(name);

      const required = [
        "Team", "Type", "From", "To",
        "Start Time [s]", "Start X", "Start Y",
        "End X", "End Y"
      ];

      for (const field of required) {
        if (column(field) < 0) {
          throw new Error("Missing CSV field: " + field);
        }
      }

      passes = rows.slice(1).map(row => ({
        team: row[column("Team")],
        type: row[column("Type")],
        from: row[column("From")],
        to: row[column("To")],
        time: number(row[column("Start Time [s]")]),
        startX: number(row[column("Start X")]),
        startY: number(row[column("Start Y")]),
        endX: number(row[column("End X")]),
        endY: number(row[column("End Y")])
      })).filter(event =>
        event.type === "PASS" &&
        event.from &&
        event.to &&
        event.time !== null &&
        event.startX !== null &&
        event.startY !== null &&
        event.endX !== null &&
        event.endY !== null
      );

      if (!passes.length) {
        throw new Error("No usable pass coordinates found.");
      }

      slider.max = passes.length - 1;
      slider.disabled = false;

      status.textContent =
        "SAMPLE READY · " + passes.length + " RECORDED PASSES";

      showPass(0);

    } catch (error) {
      console.error("UNITED HQ sample replay:", error);

      status.textContent = "SAMPLE DATA COULD NOT LOAD";
      info.textContent = error.message;
    }
  }

  loadSample();
})();
