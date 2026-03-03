/**
 * Chess.com Public API Integration
 * Uses the free Chess.com Published Data API (no auth required).
 * https://www.chess.com/news/view/published-data-api
 */
const ChessComAPI = {
  BASE: 'https://api.chess.com/pub',

  /**
   * Fetch a player's profile.
   */
  async getProfile(username) {
    const res = await fetch(`${this.BASE}/player/${username}`);
    if (!res.ok) throw new Error('Player not found');
    return res.json();
  },

  /**
   * Fetch a player's stats (ratings).
   */
  async getStats(username) {
    const res = await fetch(`${this.BASE}/player/${username}/stats`);
    if (!res.ok) throw new Error('Could not fetch stats');
    return res.json();
  },

  /**
   * Fetch recent game archives list (returns month URLs).
   */
  async getGameArchives(username) {
    const res = await fetch(`${this.BASE}/player/${username}/games/archives`);
    if (!res.ok) throw new Error('Could not fetch game archives');
    return res.json();
  },

  /**
   * Fetch games from a specific month archive URL.
   */
  async getGamesFromArchive(archiveUrl) {
    const res = await fetch(archiveUrl);
    if (!res.ok) throw new Error('Could not fetch games');
    return res.json();
  },

  /**
   * Get the most recent N games for a player.
   */
  async getRecentGames(username, count = 50) {
    const archives = await this.getGameArchives(username);
    const urls = archives.archives || [];
    if (urls.length === 0) return [];

    const games = [];
    // Fetch from most recent archive backwards
    for (let i = urls.length - 1; i >= 0 && games.length < count; i--) {
      const data = await this.getGamesFromArchive(urls[i]);
      const monthGames = data.games || [];
      games.unshift(...monthGames);
      if (games.length >= count) break;
    }
    return games.slice(-count);
  },

  /**
   * Extract the opening from a PGN string.
   */
  parseOpeningFromPGN(pgn) {
    // Look for ECO/Opening tags
    const ecoMatch = pgn.match(/\[ECOUrl "https:\/\/www\.chess\.com\/openings\/([^"]+)"\]/);
    const openingMatch = pgn.match(/\[Opening "([^"]+)"\]/);
    const ecoCode = pgn.match(/\[ECO "([^"]+)"\]/);

    let name = 'Unknown';
    if (ecoMatch) {
      name = ecoMatch[1].replace(/-/g, ' ').replace(/\.\.\./g, ' ');
    } else if (openingMatch) {
      name = openingMatch[1];
    }

    return {
      name,
      eco: ecoCode ? ecoCode[1] : '',
    };
  },

  /**
   * Parse game result, time control, etc from PGN.
   */
  parseGameInfo(game, username) {
    const lowerUser = username.toLowerCase();
    const isWhite = game.white.username.toLowerCase() === lowerUser;

    let result = 'unknown';
    const playerResult = isWhite ? game.white.result : game.black.result;
    if (playerResult === 'win') result = 'win';
    else if (playerResult === 'lose' || playerResult === 'checkmated' ||
             playerResult === 'timeout' || playerResult === 'resigned' ||
             playerResult === 'abandoned') result = 'loss';
    else result = 'draw';

    const opening = this.parseOpeningFromPGN(game.pgn || '');

    return {
      url: game.url,
      white: game.white.username,
      black: game.black.username,
      whiteRating: game.white.rating,
      blackRating: game.black.rating,
      isWhite,
      result,
      timeClass: game.time_class,
      opening,
      endTime: game.end_time,
    };
  },

  /**
   * Analyze opening frequency from a list of games.
   */
  analyzeOpenings(games, username) {
    const stats = {};
    for (const game of games) {
      const info = this.parseGameInfo(game, username);
      const key = info.opening.name;
      if (!stats[key]) {
        stats[key] = { name: key, eco: info.opening.eco, count: 0, wins: 0, losses: 0, draws: 0, asWhite: 0, asBlack: 0 };
      }
      stats[key].count++;
      if (info.result === 'win') stats[key].wins++;
      else if (info.result === 'loss') stats[key].losses++;
      else stats[key].draws++;
      if (info.isWhite) stats[key].asWhite++;
      else stats[key].asBlack++;
    }

    return Object.values(stats).sort((a, b) => b.count - a.count);
  },

  /**
   * Get primary rating from stats (prefer rapid > blitz > bullet).
   */
  getPrimaryRating(statsData) {
    const order = ['chess_rapid', 'chess_blitz', 'chess_bullet', 'chess_daily'];
    for (const key of order) {
      if (statsData[key] && statsData[key].last && statsData[key].last.rating) {
        return { type: key.replace('chess_', ''), rating: statsData[key].last.rating };
      }
    }
    return null;
  },
};
