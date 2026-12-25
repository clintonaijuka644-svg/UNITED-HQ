
(() => {
  'use strict';

  const API = 'https://qmhhiggazbfekxspcogt.supabase.co/functions/v1/united-fixtures';
  const STORAGE = 'uhq_manager_season_2026_27';
  const SEASON = '2026/27';
  const $ = id => document.getElementById(id);

  let fixtures = [];
  let progress = { results: {} };
  let currentFixture = null;
  let saving = false;
  let signedInUser = null;

  try {
    progress = JSON.parse(localStorage.getItem(STORAGE) || '{"results":{}}');
    if (!progress.results) progress.results = {};
  } catch {
    progress = { results: {} };
  }

  function safe(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;',
      '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function isUnited(match) {
    const home = match.homeTeam?.name || '';
    const away = match.awayTeam?.name || '';
    return /\bman united\b|\bmanchester united\b/i.test(home) ||
           /\bman united\b|\bmanchester united\b/i.test(away);
  }

  function isUnitedName(name) {
    return /\bman united\b|\bmanchester united\b/i.test(name || '');
  }

  function getOpponent(match) {
    return isUnitedName(match.homeTeam?.name)
      ? match.awayTeam?.name
      : match.homeTeam?.name;
  }

  function getVenue(match) {
    return isUnitedName(match.homeTeam?.name) ? 'HOME' : 'AWAY';
  }

  function getDate(match) {
    if (!match.date) return 'Date not announced';
    const date = new Date(match.date);
    if (Number.isNaN(date.getTime())) return 'Date not announced';

    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Africa/Kampala'
    });
  }

  function save() {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(progress));
    } catch (error) {
      console.warn('Could not save local season cache:', error);
    }
  }

  function getPlayedCount() {
    return Object.keys(progress.results).length;
  }

  function getNextFixture() {
    return fixtures.find(match =>
      !progress.results[String(match.id)]
    ) || null;
  }

  function getClient() {
    return window.uhqSupabase || null;
  }

  async function loadCloudResults() {
    const client = getClient();

    if (!client) {
      console.warn('Supabase client is unavailable.');
      return;
    }

    const { data: sessionData, error: sessionError } =
      await client.auth.getSession();

    if (sessionError) throw sessionError;

    const session = sessionData?.session;
    signedInUser = session?.user || null;

    if (!signedInUser) return;

    const { data, error } = await client
      .from('uhq_manager_results')
      .select('fixture_id,opponent,venue,united_goals,opponent_goals,played_at')
      .eq('season', SEASON)
      .eq('user_id', signedInUser.id);

    if (error) throw error;

    // The cloud account is the source of truth when signed in.
    const cloudResults = {};

    (data || []).forEach(row => {
      cloudResults[String(row.fixture_id)] = {
        opponent: row.opponent,
        venue: row.venue,
        homeGoals: Number(row.united_goals) || 0,
        awayGoals: Number(row.opponent_goals) || 0,
        completedAt: row.played_at
      };
    });

    progress.results = cloudResults;
    save();
  }

  function ensurePanel() {
    const live = $('uhq-live-match');
    if (!live || $('uhq-season-panel')) return;

    const panel = document.createElement('div');
    panel.id = 'uhq-season-panel';
    panel.style.cssText =
      'background:#202329;border:1px solid #3b414b;border-radius:12px;padding:14px;margin:14px 0';

    panel.innerHTML = `
      <div style="font-size:10px;letter-spacing:2px;color:#ff788d;font-weight:900">
        UNITED HQ • MANAGER COMPETITION
      </div>
      <h3 style="margin:7px 0;font-size:18px">Your Premier League Season</h3>
      <div id="uhq-season-status" style="font-size:12px;color:#c6c9d0">
        Loading official fixtures...
      </div>
      <div id="uhq-season-fixture" style="margin-top:12px"></div>
      <div id="uhq-season-progress" style="font-size:11px;color:#aeb3bd;margin-top:12px"></div>
      <div id="uhq-season-results" style="margin-top:12px"></div>
    `;

    live.insertBefore(panel, live.children[1]);

    const opponentInput = $('lm-opponent');
    if (opponentInput?.parentElement) {
      opponentInput.parentElement.style.display = 'none';
    }
  }

  function render() {
    const status = $('uhq-season-status');
    const fixtureBox = $('uhq-season-fixture');
    const progressBox = $('uhq-season-progress');
    const resultsBox = $('uhq-season-results');

    if (!status || !fixtureBox) return;

    const completed = getPlayedCount();
    const total = fixtures.length;
    currentFixture = getNextFixture();

    progressBox.textContent =
      `Season progress: ${completed} of ${total} matches completed.`;

    if (!signedInUser) {
      status.textContent =
        'Sign in to submit results to the shared manager competition.';
    } else {
      status.textContent =
        'Your results are connected to your UNITED HQ account.';
    }

    if (!currentFixture) {
      status.textContent = 'Season complete!';
      fixtureBox.innerHTML = `
        <div style="font-size:17px;font-weight:900;color:#69df9a">
          FULL SEASON COMPLETED
        </div>
        <p style="font-size:12px;color:#c6c9d0">
          You have completed every Manchester United league fixture.
        </p>
      `;
      window.UHQ_SEASON_CURRENT_FIXTURE = null;
    } else {
      const opponent = getOpponent(currentFixture);
      const matchNumber = fixtures.indexOf(currentFixture) + 1;

      fixtureBox.innerHTML = `
        <div style="font-size:10px;color:#ff9baa;font-weight:900">
          MATCH ${matchNumber} OF ${total} • ${getVenue(currentFixture)}
        </div>
        <div style="font-size:19px;font-weight:900;margin:8px 0">
          MANCHESTER UNITED
        </div>
        <div style="font-size:13px;color:#aeb3bd;margin:4px 0">VS</div>
        <div style="font-size:19px;font-weight:900;margin:8px 0">
          ${safe(opponent)}
        </div>
        <div style="font-size:11px;color:#aeb3bd">
          Scheduled date: ${safe(getDate(currentFixture))}
        </div>
        <div style="font-size:11px;color:#ff9baa;margin-top:8px">
          You can play this fixture whenever you want.
        </div>
      `;

      window.UHQ_SEASON_CURRENT_FIXTURE = {
        id: String(currentFixture.id),
        opponent,
        venue: getVenue(currentFixture),
        matchNumber,
        total
      };
    }

    const savedResults = Object.entries(progress.results);

    resultsBox.innerHTML = savedResults.length
      ? `<details>
          <summary style="cursor:pointer;font-size:12px;font-weight:800">
            View completed matches (${savedResults.length})
          </summary>
          <div style="margin-top:8px">
            ${savedResults.map(([id, result]) => `
              <div style="padding:8px 0;border-bottom:1px solid #383c44;font-size:11px">
                <strong>${safe(result.opponent)}</strong>
                <span style="float:right">
                  ${Number(result.homeGoals) || 0} - ${Number(result.awayGoals) || 0}
                </span>
              </div>
            `).join('')}
          </div>
        </details>`
      : '<div style="font-size:11px;color:#aeb3bd">No completed matches yet.</div>';
  }

  window.UHQ_SEASON_RECORD_RESULT = async function(result) {
    if (saving) return false;

    const fixture = window.UHQ_SEASON_CURRENT_FIXTURE;
    const client = getClient();

    if (!fixture || !result) return false;

    if (!client) {
      alert('The competition connection is unavailable. Please refresh and try again.');
      return false;
    }

    const { data: sessionData, error: sessionError } =
      await client.auth.getSession();

    if (sessionError || !sessionData?.session?.user) {
      alert('Please sign in before submitting your competition result.');
      window.location.href =
        'account.html?next=' + encodeURIComponent('tactical-lab.html');
      return false;
    }

    signedInUser = sessionData.session.user;

    if (progress.results[fixture.id]) {
      alert('This fixture has already been completed.');
      return false;
    }

    // Only allow the next scheduled fixture.
    const next = getNextFixture();

    if (!next || String(next.id) !== fixture.id) {
      alert('This is not your next scheduled fixture. Refresh the Tactical Lab.');
      return false;
    }

    const unitedGoals = Math.max(
      0, Math.floor(Number(result.homeGoals) || 0)
    );

    const opponentGoals = Math.max(
      0, Math.floor(Number(result.awayGoals) || 0)
    );

    saving = true;

    const status = $('uhq-season-status');
    if (status) status.textContent = 'Submitting your result to the competition...';

    try {
      const { error } = await client
        .from('uhq_manager_results')
        .insert({
          season: SEASON,
          user_id: signedInUser.id,
          fixture_id: fixture.id,
          opponent: fixture.opponent,
          venue: fixture.venue,
          united_goals: unitedGoals,
          opponent_goals: opponentGoals
        });

      if (error) {
        if (error.code === '23505') {
          throw new Error('This fixture has already been submitted to your account.');
        }
        throw error;
      }

      progress.results[fixture.id] = {
        opponent: fixture.opponent,
        venue: fixture.venue,
        homeGoals: unitedGoals,
        awayGoals: opponentGoals,
        completedAt: new Date().toISOString()
      };

      save();
      render();

      alert('Result submitted successfully to the manager competition.');
      return true;

    } catch (error) {
      console.error('Competition result submission:', error);

      if (status) {
        status.textContent =
          'Result submission failed. Your result was not added to the competition.';
      }

      alert(
        'Could not submit your result: ' +
        (error.message || 'Please check your connection and try again.')
      );

      return false;

    } finally {
      saving = false;
    }
  };

  async function init() {
    ensurePanel();

    try {
      const response = await fetch(API);

      if (!response.ok) {
        throw new Error(`Fixture service returned ${response.status}`);
      }

      const data = await response.json();

      if (!Array.isArray(data.matches)) {
        throw new Error('The fixture service did not return a matches list.');
      }

      fixtures = data.matches
        .filter(isUnited)
        .filter(match => match.id !== undefined && match.id !== null)
        .sort((a, b) => new Date(a.date) - new Date(b.date));

      if (!fixtures.length) {
        throw new Error('No Manchester United fixtures were found.');
      }

      await loadCloudResults();
      render();

    } catch (error) {
      console.error('Season competition:', error);

      const statusBox = $('uhq-season-status');
      const fixtureBox = $('uhq-season-fixture');

      if (statusBox) {
        statusBox.textContent =
          'Competition loading error: ' +
          (error?.message || String(error));
      }

      if (fixtureBox) {
        fixtureBox.innerHTML = `
          <button id="uhq-season-retry"
            style="background:#c8102e;color:white;border:0;padding:10px 14px;border-radius:8px">
            Retry loading competition
          </button>
        `;
      }

      $('uhq-season-retry')?.addEventListener('click', init);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
