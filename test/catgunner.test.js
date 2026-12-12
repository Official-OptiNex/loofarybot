// Cat Gunner: the ported PlayFab client (login + top-100, ticket renew, stage formatting), the
// credential sealer, and the leaderboard embed/pagination rendering. No live API calls.
process.env.TOKEN = 'test-token-abc';
process.env.CLIENT_ID = '123';
process.env.MONGODB_URI = 'mongodb://x';
const root = require('path').join(__dirname, '..') + '/';
const assert = require('assert');
const pf = require(root + 'src/bot/cogs/modules/playfab');
const secretBox = require(root + 'src/bot/utils/secretBox');
const cg = require(root + 'src/bot/cogs/modules/catGunner');

(async () => {
  // ---- PlayFab client (mocked request), mirroring the reference script's self-test
  const sample = { Leaderboard: [{ Position: 0, DisplayName: 'Example', StatValue: 14994 }, { Position: 1, DisplayName: 'Two', StatValue: 9990 }], Version: 7 };
  let calls = [];
  const seq = [{ SessionTicket: 'test1' }, sample]; // login, then leaderboard
  const request = async (path, payload, ticket) => { calls.push({ path, ticket }); const v = seq.shift(); if (v instanceof Error) throw v; return v; };
  const client = new pf.LeaderboardClient({ email: 'm@e.invalid', password: 'pw', request });
  const res = await client.getTop100('stage', 'en');
  assert.equal(res.statistic, 'StageRanking_New_EN', 'stage/en statistic name');
  assert.equal(res.version, 7);
  assert.equal(res.entries[0].rank, 1, 'Position 0 → rank 1');
  assert.equal(res.entries[0].stage, '1500-5', 'score 14994 → stage 1500-5');
  assert.equal(res.entries[1].stage, '1000-1', 'score 9990 → stage 1000-1');
  assert.equal(calls.length, 2, 'logged in once then fetched');
  assert.equal(pf.statisticName('hunt', 'jp'), 'MonsterRanking_New_JP', 'hunt/jp name');
  assert.equal(pf.statisticName('raid', 'kr'), 'RaidRanking_New', 'kr has no suffix');
  console.log('✓ playfab: login + top-100, names, stage formatting');

  // ticket renewal on an auth error, exactly once
  seq.push(new pf.PlayFabError(401, 'InvalidSessionTicket'), { SessionTicket: 'test2' }, sample);
  calls = [];
  const res2 = await client.getTop100('boss', 'en');
  assert.equal(res2.entries.length, 2);
  assert.equal(calls.length, 3, 'fetch → auth error → re-login → fetch');
  assert.equal(calls[2].ticket, 'test2', 'retried with the fresh ticket');
  // a non-auth error is NOT retried
  seq.push(new pf.PlayFabError(429, 'TooManyRequests'));
  await assert.rejects(() => client.getTop100('raid', 'en'), (e) => e.status === 429, 'rate-limit bubbles up, no retry');
  console.log('✓ playfab: renews the ticket once on auth errors, never on others');

  // ---- credential sealer (TOKEN-derived key, no new env secret)
  const blob = secretBox.seal('super-secret-pw');
  assert.ok(secretBox.isSealed(blob) && blob.data !== 'super-secret-pw', 'stored encrypted, not plaintext');
  assert.equal(secretBox.open(blob), 'super-secret-pw', 'round-trips back');
  assert.equal(secretBox.open({ iv: 'x', tag: 'y', data: 'z' }), null, 'garbage → null, never throws');
  console.log('✓ secretBox: encrypts the password at rest, round-trips, fails safe');

  // ---- embed + pagination
  const entries = Array.from({ length: 100 }, (_, i) => ({ rank: i + 1, name: `P${i + 1}`, score: 100000 - i * 7, stage: `${Math.floor((100000 - i * 7) / 10) + 1}-${((100000 - i * 7) % 10) + 1}` }));
  const snap = { entries, version: 7, nextAt: 1_900_000_000 };
  const cfg = { boards: {} };
  const p0 = cg.renderBoard(cfg, 'en', 'stage', snap, 0);
  const e0 = p0.embeds[0].toJSON();
  assert.ok(/Main Stage — English/.test(e0.title) && !/🇬🇧|GB/.test(e0.title), 'title shows mode + plain language (no flag)');
  assert.ok(e0.description.split('\n').length === 10, 'ten rows per page');
  assert.ok(/🥇/.test(e0.description) && /`\d+-\d+`/.test(e0.description), 'medal + stage code shown');
  // prettier rows: bold name + bold score, padded #code for ranks 4+, 🏁 stage code
  assert.ok(/🥇\s+\*\*P1\*\*\s+·\s+\*\*/.test(e0.description), 'top-3 row: medal + bold name + bold score');
  assert.ok(/`#04`/.test(cg.formatRow({ rank: 4, name: 'Cat', score: 1234 }, 'boss')), 'ranks 4+ show a padded #code');
  assert.ok(/🏁 `10-1`/.test(cg.formatRow({ rank: 1, name: 'C', score: 90, stage: '10-1' }, 'stage')), 'stage shows a 🏁 code');
  assert.equal(cg.LANG_LABEL.en, 'English', 'no flag emoji in the language label');
  assert.ok(/Updating <t:1900000000:R>/.test(JSON.stringify(e0.fields)), 'live countdown timestamp');
  assert.ok(/Ranks 1-10 of 100/.test(e0.footer.text), 'footer range');
  // first page disables « and ‹, enables › »
  const btns0 = p0.components[0].toJSON().components;
  assert.equal(btns0.length, 5, '« ‹ [label] › »');
  assert.ok(btns0[0].disabled && btns0[1].disabled && !btns0[3].disabled && !btns0[4].disabled, 'edges disabled on page 1');
  // Every custom_id in the row must be UNIQUE — Discord rejects a message with duplicates (this was the
  // bug that stopped every board from posting: on page 0, « and ‹ both targeted page 0).
  const ids0 = btns0.map((b) => b.custom_id);
  assert.equal(new Set(ids0).size, ids0.length, 'all pager custom_ids are unique (no duplicate → Discord accepts the message)');
  assert.ok(/^cg:p:en:stage:1:/.test(btns0[3].custom_id), 'next → page 1');
  assert.ok(/^cg:p:en:stage:9:/.test(btns0[4].custom_id), '» → last page (10 pages)');
  // and the pager is unique even on a 1-page board (fresh/empty), which is what enable posts first
  const onePage = cg.renderBoard(cfg, 'en', 'stage', { entries: [] }, 0).components[0].toJSON().components.map((b) => b.custom_id);
  assert.equal(new Set(onePage).size, onePage.length, 'single-page board has unique custom_ids too');
  // last page
  const p9 = cg.renderBoard(cfg, 'en', 'stage', snap, 9);
  const btns9 = p9.components[0].toJSON().components;
  assert.ok(!btns9[0].disabled && !btns9[1].disabled && btns9[3].disabled && btns9[4].disabled, 'edges flip on the last page');
  assert.ok(/Ranks 91-100 of 100/.test(p9.embeds[0].toJSON().footer.text), 'last-page range');
  // out-of-range page clamps
  assert.ok(/Ranks 91-100/.test(cg.renderBoard(cfg, 'en', 'stage', snap, 99).embeds[0].toJSON().footer.text), 'clamps past the end');
  console.log('✓ render: 10/page, medals, live countdown, edge-disabled pager, clamping');

  // ---- appearance defaults + overrides, and the refresh sequence (Raid removed)
  assert.deepEqual(cg.boardAppearance({ boards: {} }, 'hunt'), { title: 'Monster Hunt', emoji: '🐾', color: '#2ECC71' }, 'defaults');
  assert.deepEqual(cg.boardAppearance({ boards: { hunt: { title: 'HUNT TIME', color: 'nope' } } }, 'hunt'), { title: 'HUNT TIME', emoji: '🐾', color: '#2ECC71' }, 'override title, ignore bad color');
  assert.ok(!('raid' in cg.BOARD_DEFAULTS) && !('raid' in cg.MODE_LABEL), 'Raid is gone');
  assert.equal(cg.SEQUENCE.length, 9, '3 langs × 3 modes');
  assert.deepEqual(cg.SEQUENCE[0], { lang: 'en', mode: 'stage' }, 'English Main Stage first');
  assert.deepEqual(cg.SEQUENCE.slice(0, 3).map((s) => s.mode), ['stage', 'boss', 'hunt'], 'per-language update order');
  assert.deepEqual(cg.POST_ORDER, ['hunt', 'boss', 'stage'], 'Main Stage posted last (bottom of channel)');
  console.log('✓ appearance + sequence: Raid removed, update order, bottom-most Main Stage');

  // ---- channel permissions: everyone view-only + read history; the bot can post
  const { PermissionFlagsBits: P } = require(root + 'node_modules/discord.js');
  const ov = cg.permissionOverwrites({ roles: { everyone: { id: 'everyone' } }, members: { me: { id: 'bot1' } } });
  const everyone = ov.find((o) => o.id === 'everyone');
  const botOv = ov.find((o) => o.id === 'bot1');
  assert.ok(everyone.deny.includes(P.SendMessages) && everyone.allow.includes(P.ViewChannel) && everyone.allow.includes(P.ReadMessageHistory), '@everyone: view + read history, no sending');
  assert.ok(botOv && botOv.allow.includes(P.SendMessages) && botOv.allow.includes(P.EmbedLinks), 'the bot is explicitly allowed to post (so the @everyone deny does not block it)');
  console.log('✓ permissions: @everyone view-only + read history, bot can post');

  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
