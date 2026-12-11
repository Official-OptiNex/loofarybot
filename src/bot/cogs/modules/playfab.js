// Read-only PlayFab leaderboard client for Cat Gunner (title 28161). Ported from the reference Python
// script: logs in with an email/password, reads the top-100 of a ranking, auto-renews the session
// ticket once on an explicit auth error. No account creation, saves, or score writes — reads only.
const TITLE = '28161';
const HOST = `https://${TITLE}.playfabapi.com`;
// Game mode → PlayFab statistic family, and UI region → statistic suffix. Name = family + '_New' + suffix.
const MODES = { stage: 'StageRanking', boss: 'BossRanking', hunt: 'MonsterRanking', raid: 'RaidRanking' };
const SUFFIXES = { en: '_EN', kr: '', jp: '_JP' };
const AUTH_ERRORS = new Set(['InvalidSessionTicket', 'SessionTicketExpired', 'NotAuthenticated']);
const ENDPOINTS = new Set(['/Client/LoginWithEmailAddress', '/Client/GetLeaderboard']);

class PlayFabError extends Error {
  constructor(status, code) {
    super(`PlayFab HTTP ${status}: ${code}`);
    this.name = 'PlayFabError';
    this.status = status;
    this.code = code;
  }
}

function statisticName(mode, region) {
  if (!MODES[mode]) throw new Error(`Unknown mode: ${mode}`);
  if (!(region in SUFFIXES)) throw new Error(`Unknown region: ${region}`);
  return MODES[mode] + '_New' + SUFFIXES[region];
}

// POST to one of the two allowed endpoints. Never logs bodies, credentials, or session tickets.
async function post(path, payload, ticket = null) {
  if (!ENDPOINTS.has(path)) throw new Error('Unsupported endpoint');
  const headers = { 'Content-Type': 'application/json' };
  if (ticket) headers['X-Authorization'] = ticket;
  let res;
  try {
    res = await fetch(HOST + path, { method: 'POST', headers, body: JSON.stringify(payload), redirect: 'manual' });
  } catch {
    throw new PlayFabError(0, 'NetworkError');
  }
  if (!res.ok) {
    let code = 'UnknownError';
    try {
      const body = await res.json();
      if (typeof body?.error === 'string') code = body.error;
    } catch {
      /* non-JSON error body — keep UnknownError */
    }
    if (typeof code !== 'string' || !/^[A-Za-z0-9]{1,100}$/.test(code)) code = 'UnknownError';
    throw new PlayFabError(res.status, code);
  }
  const data = await res.json();
  return data.data;
}

class LeaderboardClient {
  constructor({ email, password, request = post } = {}) {
    if (!email || !password) throw new Error('PlayFab email and password are required.');
    this._email = email;
    this._password = password;
    this._request = request;
    this._ticket = null;
    this._chain = Promise.resolve(); // serialize so concurrent reads don't double-login
  }

  async _login() {
    const result = await this._request('/Client/LoginWithEmailAddress', { TitleId: TITLE, Email: this._email, Password: this._password });
    const ticket = result?.SessionTicket;
    if (typeof ticket !== 'string' || !ticket) throw new Error('Login did not return a valid session ticket.');
    this._ticket = ticket;
  }

  /** Top 100 of a mode/region. Returns { statistic, version, entries:[{rank,name,score,stage?}] }. */
  async getTop100(mode = 'stage', region = 'en') {
    const name = statisticName(mode, region);
    const payload = { StatisticName: name, StartPosition: 0, MaxResultsCount: 100 };
    const run = async () => {
      if (!this._ticket) await this._login();
      try {
        return await this._request('/Client/GetLeaderboard', payload, this._ticket);
      } catch (err) {
        // Only renew on an explicit auth error — never on forbidden access, rate limits, or arbitrary failures.
        if (!(err instanceof PlayFabError) || !AUTH_ERRORS.has(err.code)) throw err;
        this._ticket = null;
        await this._login();
        return this._request('/Client/GetLeaderboard', payload, this._ticket);
      }
    };
    const task = this._chain.then(run, run);
    this._chain = task.catch(() => {}); // keep the chain alive after a failure
    const data = await task;

    const entries = (data.Leaderboard || []).map((item) => {
      const score = parseInt(item.StatValue, 10) || 0;
      const row = { rank: parseInt(item.Position, 10) + 1, name: item.DisplayName || '(unnamed)', score };
      if (mode === 'stage') row.stage = `${Math.floor(score / 10) + 1}-${(score % 10) + 1}`;
      return row;
    });
    return { statistic: name, version: data.Version ?? null, entries };
  }
}

module.exports = { TITLE, MODES, SUFFIXES, AUTH_ERRORS, PlayFabError, LeaderboardClient, post, statisticName };
