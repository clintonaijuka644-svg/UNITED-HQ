
(() => {
  'use strict';

  const BASE = 'https://www.thesportsdb.com/api/v1/json/123';
  const CACHE_KEY = 'uhq_opposition_squad_cache_v1';
  const CACHE_TIME = 24 * 60 * 60 * 1000;

  const aliases = {
    'Man City': 'Manchester City',
    'Spurs': 'Tottenham Hotspur',
    'Wolves': 'Wolverhampton Wanderers',
    'West Ham': 'West Ham United',
    'Newcastle': 'Newcastle United',
    'Brighton': 'Brighton and Hove Albion',
    'Nottm Forest': 'Nottingham Forest',
    'Palace': 'Crystal Palace'
  };

  function normalise(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/\b(fc|afc)\b/g, '')
      .replace(/[^a-z0-9]/g, '');
  }

  function readCache() {
    try {
      return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function writeCache(cache) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch (error) {
      console.warn('Squad cache unavailable:', error);
    }
  }

  async function request(url) {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error('Squad service returned HTTP ' + response.status);
    }

    return response.json();
  }

  async function findTeam(teamName) {
    const officialName = aliases[teamName] || teamName;

    const data = await request(
      BASE + '/searchteams.php?t=' + encodeURIComponent(officialName)
    );

    const teams = data.teams || [];

    const exact = teams.find(team =>
      normalise(team.strTeam) === normalise(officialName)
    );

    const selected = exact || teams[0];

    if (!selected || !selected.idTeam) {
      throw new Error('Could not find the squad for ' + teamName);
    }

    return selected;
  }

  function positionGroup(position) {
    const value = String(position || '').toLowerCase();

    if (value.includes('goalkeeper')) return 0;
    if (
      value.includes('defender') ||
      value.includes('back') ||
      value.includes('sweeper')
    ) return 1;

    if (
      value.includes('midfielder') ||
      value.includes('wing')
    ) return 2;

    if (
      value.includes('forward') ||
      value.includes('striker') ||
      value.includes('attacker')
    ) return 3;

    return 4;
  }

  async function load(teamName) {
    if (!teamName) {
      throw new Error('No opponent was supplied by the season fixture.');
    }

    const cache = readCache();
    const key = normalise(teamName);
    const saved = cache[key];

    if (
      saved &&
      saved.time &&
      Date.now() - saved.time < CACHE_TIME &&
      Array.isArray(saved.players) &&
      saved.players.length
    ) {
      return {
        team: saved.team,
        players: saved.players,
        cached: true
      };
    }

    const team = await findTeam(teamName);

    const data = await request(
      BASE + '/lookup_all_players.php?id=' +
      encodeURIComponent(team.idTeam)
    );

    const players = (data.player || [])
      .filter(player => player.strPlayer)
      .map(player => ({
        name: player.strPlayer.trim(),
        position: player.strPosition || 'Player'
      }))
      .filter((player, index, array) =>
        array.findIndex(item =>
          item.name.toLowerCase() === player.name.toLowerCase()
        ) === index
      )
      .sort((a, b) =>
        positionGroup(a.position) - positionGroup(b.position)
      );

    if (!players.length) {
      throw new Error('No player names were returned for ' + teamName);
    }

    cache[key] = {
      time: Date.now(),
      team: team.strTeam,
      players
    };

    writeCache(cache);

    return {
      team: team.strTeam,
      players,
      cached: false
    };
  }

  window.UHQ_OPPOSITION_SQUADS = { load };
})();
