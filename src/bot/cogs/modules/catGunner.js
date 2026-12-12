// Cat Gunner leaderboards: auto-built category with English / Korean / Japanese channels, each holding
// a live, paginated embed per game mode. Every ~2 hours each board refreshes, ~10s apart, cycling
// per language (Main Stage → Boss → Monster Hunt) then on to the next language. See playfab.js.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits } = require('discord.js');
const CatGunnerConfig = require('../../../database/models/CatGunnerConfig');
const CatGunnerBoard = require('../../../database/models/CatGunnerBoard');
const { LeaderboardClient } = require('./playfab');
const secretBox = require('../../utils/secretBox');

const LANGS = ['en', 'kr', 'jp'];
const LANG_LABEL = { en: 'English', kr: 'Korean', jp: 'Japanese' };
// Posted oldest→newest so Main Stage lands at the BOTTOM of the channel (seen first).
const POST_ORDER = ['hunt', 'boss', 'stage'];
// Refreshed in this order within each language, then the next language.
const UPDATE_ORDER = ['stage', 'boss', 'hunt'];
const MODE_LABEL = { stage: 'Main Stage', boss: 'Boss', hunt: 'Monster Hunt' };
const BOARD_DEFAULTS = {
  stage: { title: 'Main Stage', emoji: '🎯', color: '#F1C40F' },
  boss: { title: 'Boss', emoji: '👹', color: '#E74C3C' },
  hunt: { title: 'Monster Hunt', emoji: '🐾', color: '#2ECC71' }
};
const PAGE_SIZE = 10;
const CYCLE_MS = 2 * 60 * 60 * 1000;
const STAGGER_MS = 10 * 1000;
const CYCLE_SECONDS = CYCLE_MS / 1000;
const MEDALS = ['🥇', '🥈', '🥉'];

// The full refresh sequence: 3 languages × 4 modes = 12 boards.
const SEQUENCE = LANGS.flatMap((lang) => UPDATE_ORDER.map((mode) => ({ lang, mode })));

/* ------------------------------------------------------------------ config */

/** Load the config. Pass withPassword to include the (encrypted) credential blob. */
async function getConfig(guildId, { withPassword = false } = {}) {
  const q = CatGunnerConfig.findOne({ guildId });
  if (withPassword) q.select('+password');
  return q.exec();
}

/** Normalized channels map, always with all three languages present. */
function channelsOf(cfg) {
  const c = (cfg && cfg.channels) || {};
  const defName = { en: 'english', kr: 'korean', jp: 'japanese' };
  const out = {};
  for (const lang of LANGS) out[lang] = { name: (c[lang] && c[lang].name) || defName[lang], id: (c[lang] && c[lang].id) || null };
  return out;
}

/** A game mode's appearance = defaults overlaid with the server's overrides. */
function boardAppearance(cfg, mode) {
  const o = (cfg && cfg.boards && cfg.boards[mode]) || {};
  const d = BOARD_DEFAULTS[mode];
  return {
    title: (o.title || '').toString().trim() || d.title,
    emoji: (o.emoji || '').toString().trim() || d.emoji,
    color: /^#[0-9a-fA-F]{6}$/.test(o.color || '') ? o.color : d.color
  };
}

/** The decrypted PlayFab credentials, or null if not set / unreadable. cfg must be loaded withPassword. */
function credentials(cfg) {
  if (!cfg || !cfg.email || !cfg.password) return null;
  const password = secretBox.open(cfg.password);
  if (!password) return null;
  return { email: cfg.email, password };
}
const hasCredentials = (cfg) => !!(cfg && cfg.email && secretBox.isSealed(cfg.password));

/* ------------------------------------------------------------------ rendering */

function formatRow(entry, mode) {
  const badge = entry.rank <= 3 ? MEDALS[entry.rank - 1] : `\`#${String(entry.rank).padStart(2, '0')}\``;
  const name = String(entry.name || '(unnamed)').replace(/[`*_~|>@]/g, '').trim().slice(0, 24) || '(unnamed)';
  const score = Number(entry.score || 0).toLocaleString('en-US');
  const stage = mode === 'stage' && entry.stage ? `  ·  🏁 \`${entry.stage}\`` : '';
  return `${badge}  **${name}**  ·  **${score}**${stage}`;
}

/** Build the embed + pagination row for one board at a given page. snapshot = CatGunnerBoard doc. */
function renderBoard(cfg, lang, mode, snapshot, page = 0) {
  const look = boardAppearance(cfg, mode);
  const entries = (snapshot && snapshot.entries) || [];
  const pages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  page = Math.min(Math.max(0, page | 0), pages - 1);
  const start = page * PAGE_SIZE;
  const slice = entries.slice(start, start + PAGE_SIZE);
  const body = slice.length ? slice.map((e) => formatRow(e, mode)).join('\n') : '*No entries yet — updating soon.*';
  const nextAt = (snapshot && snapshot.nextAt) || Math.floor(Date.now() / 1000) + CYCLE_SECONDS;

  const embed = new EmbedBuilder()
    .setColor(look.color)
    .setTitle(`${look.emoji} ${look.title} — ${LANG_LABEL[lang]}`)
    .setDescription(body)
    .addFields({ name: '​', value: `🔄 Updating <t:${nextAt}:R>` })
    .setFooter({ text: (entries.length ? `Ranks ${start + 1}-${start + slice.length} of ${entries.length}` : 'Cat Gunner') + (snapshot && snapshot.version != null ? ` · v${snapshot.version}` : '') });

  return { embeds: [embed], components: [pageRow(lang, mode, page, pages, entries.length)] };
}

// « ‹ 1-10 › »  — the middle is a disabled label; ends disable at the edges. Each custom_id carries a
// unique key (ff/pv/nx/ll) so two buttons that point at the same page don't collide — Discord rejects a
// message with duplicate component custom_ids, which was stopping every board from posting.
function pageRow(lang, mode, page, pages, total = pages * PAGE_SIZE) {
  const label = total ? `${page * PAGE_SIZE + 1}-${Math.min((page + 1) * PAGE_SIZE, total)}` : '1-10';
  const btn = (key, target, text, disabled) => new ButtonBuilder().setCustomId(`cg:p:${lang}:${mode}:${target}:${key}`).setLabel(text).setStyle(ButtonStyle.Secondary).setDisabled(disabled);
  return new ActionRowBuilder().addComponents(
    btn('ff', 0, '«', page === 0),
    btn('pv', Math.max(0, page - 1), '‹', page === 0),
    new ButtonBuilder().setCustomId(`cg:noop:${lang}:${mode}`).setLabel(label).setStyle(ButtonStyle.Primary).setDisabled(true),
    btn('nx', Math.min(pages - 1, page + 1), '›', page >= pages - 1),
    btn('ll', pages - 1, '»', page >= pages - 1)
  );
}

/** Pagination button handler (customId `cg:p:<lang>:<mode>:<page>`). Shared — edits the message for all. */
async function handleCatGunnerButton(interaction) {
  if (interaction.customId.startsWith('cg:noop')) return interaction.deferUpdate().catch(() => null);
  const [, , lang, mode, target] = interaction.customId.split(':'); // cg:p:<lang>:<mode>:<target>:<key>

  const snapshot = await CatGunnerBoard.findOne({ guildId: interaction.guildId, lang, mode }).lean();
  if (!snapshot) return interaction.reply({ content: 'This leaderboard isn’t set up anymore.', ephemeral: true });
  const cfg = await getConfig(interaction.guildId);
  return interaction.update(renderBoard(cfg, lang, mode, snapshot, Number(target) || 0));
}

/* ------------------------------------------------------------------ fetch + update one board */

async function fetchAndUpdate(client, guild, cfg, pf, lang, mode) {
  const { statistic, version, entries } = await pf.getTop100(mode, lang);
  const nextAt = Math.floor(Date.now() / 1000) + CYCLE_SECONDS;
  const snap = await CatGunnerBoard.findOneAndUpdate(
    { guildId: guild.id, lang, mode },
    { $set: { statistic, version, entries, fetchedAt: new Date(), nextAt } },
    { new: true, upsert: true }
  );
  const channel = guild.channels.cache.get(snap.channelId) || (snap.channelId ? await guild.channels.fetch(snap.channelId).catch(() => null) : null);
  if (!channel) return; // layout gone — a re-enable will rebuild it
  const view = renderBoard(cfg, lang, mode, snap, 0);
  let message = snap.messageId ? await channel.messages.fetch(snap.messageId).catch(() => null) : null;
  if (message) await message.edit(view).catch(() => (message = null));
  if (!message) {
    const sent = await channel.send(view).catch(() => null);
    if (sent) await CatGunnerBoard.updateOne({ _id: snap._id }, { $set: { messageId: sent.id } });
  }
}

/* ------------------------------------------------------------------ layout (category + channels + messages) */

// Everyone can view + read history but not post; LoofaryBot can post (it's a member of @everyone, so it
// MUST be allowed explicitly or the @everyone deny would block it too).
function permissionOverwrites(guild) {
  const me = guild.members.me;
  const P = PermissionFlagsBits;
  return [
    { id: guild.roles.everyone.id, allow: [P.ViewChannel, P.ReadMessageHistory], deny: [P.SendMessages, P.AddReactions, P.CreatePublicThreads, P.CreatePrivateThreads, P.SendMessagesInThreads] },
    ...(me ? [{ id: me.id, allow: [P.ViewChannel, P.SendMessages, P.EmbedLinks, P.ReadMessageHistory, P.ManageMessages] }] : [])
  ];
}

/** Create the category, the 3 channels, and the 12 placeholder messages (idempotent-ish). */
async function ensureLayout(guild, cfg) {
  const me = guild.members.me;
  if (!me?.permissions.has(PermissionFlagsBits.ManageChannels)) return { error: 'I need the **Manage Channels** permission to build the leaderboard channels.' };
  if (!me.permissions.has(PermissionFlagsBits.ManageRoles)) return { error: 'I need the **Manage Roles** permission to make the channels read-only (so only I can post in them).' };

  const overwrites = permissionOverwrites(guild);
  let category = cfg.categoryId ? guild.channels.cache.get(cfg.categoryId) : null;
  if (!category) {
    category = await guild.channels.create({ name: cfg.categoryName || BOARD_DEFAULTS.stage.title, type: ChannelType.GuildCategory, permissionOverwrites: overwrites }).catch(() => null);
    if (!category) return { error: "Couldn't create the category — check my permissions." };
    cfg.categoryId = category.id;
  } else {
    await category.permissionOverwrites.set(overwrites).catch(() => null); // self-heal perms
  }

  const channels = channelsOf(cfg);
  for (const lang of LANGS) {
    let channel = channels[lang].id ? guild.channels.cache.get(channels[lang].id) : null;
    if (!channel) {
      channel = await guild.channels
        .create({ name: channels[lang].name, type: ChannelType.GuildText, parent: category.id, permissionOverwrites: overwrites, topic: `Cat Gunner ${LANG_LABEL[lang]} leaderboards — auto-updated by LoofaryBot` })
        .catch(() => null);
      if (!channel) return { error: `Couldn't create the ${LANG_LABEL[lang]} channel.` };
      channels[lang].id = channel.id;
    } else {
      // Existing channel (e.g. from an earlier attempt): re-apply so the bot can post and others can't.
      await channel.permissionOverwrites.set(overwrites).catch(() => null);
    }
    // Post placeholders bottom-to-top so Main Stage ends up last (bottom).
    for (const mode of POST_ORDER) {
      let snap = await CatGunnerBoard.findOne({ guildId: guild.id, lang, mode });
      const existing = snap?.messageId ? await channel.messages.fetch(snap.messageId).catch(() => null) : null;
      if (existing) continue;
      const view = renderBoard(cfg, lang, mode, snap, 0);
      let sendErr = null;
      const sent = await channel.send(view).catch((e) => { sendErr = e; return null; });
      if (!sent) return { error: `Couldn't post in the ${LANG_LABEL[lang]} channel (#${channel.name}): ${sendErr?.message || 'unknown error'}.` };
      await CatGunnerBoard.findOneAndUpdate(
        { guildId: guild.id, lang, mode },
        { $set: { channelId: channel.id, messageId: sent.id } },
        { upsert: true }
      );
    }
  }
  // Remove boards for modes no longer offered (e.g. the retired Raid board) and their messages.
  const stale = await CatGunnerBoard.find({ guildId: guild.id, mode: { $nin: POST_ORDER } });
  for (const s of stale) {
    if (s.channelId && s.messageId) {
      await guild.channels.fetch(s.channelId).then((c) => c?.messages.fetch(s.messageId)).then((m) => m?.delete().catch(() => null)).catch(() => null);
    }
  }
  if (stale.length) await CatGunnerBoard.deleteMany({ guildId: guild.id, mode: { $nin: POST_ORDER } });

  cfg.channels = channels;
  await cfg.save();
  return { category };
}

/* ------------------------------------------------------------------ the cycle + scheduler */

const running = new Set(); // guildIds currently mid-cycle (avoid overlap)
const timers = new Map(); // guildId -> timeout

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** One full refresh pass: every board, ~10s apart, in the per-language order. */
async function runCycle(client, guildId) {
  if (running.has(guildId)) return;
  running.add(guildId);
  try {
    const guild = client.guilds.cache.get(guildId);
    const cfg = await getConfig(guildId, { withPassword: true });
    if (!guild || !cfg || !cfg.enabled) return;
    const creds = credentials(cfg);
    if (!creds) return; // credentials missing/unreadable — nothing to do
    const pf = new LeaderboardClient(creds);
    for (let i = 0; i < SEQUENCE.length; i++) {
      const { lang, mode } = SEQUENCE[i];
      try {
        await fetchAndUpdate(client, guild, cfg, pf, lang, mode);
      } catch (err) {
        console.error(`[catgunner] ${guildId} ${lang}/${mode} update failed:`, err.message);
      }
      if (i < SEQUENCE.length - 1) await sleep(STAGGER_MS);
    }
    await CatGunnerConfig.updateOne({ guildId }, { $set: { nextRunAt: Date.now() + CYCLE_MS } });
  } finally {
    running.delete(guildId);
  }
}

/** (Re)start the 2-hour timer for one guild. firstDelay lets us refresh soon after enable/startup. */
function scheduleGuild(client, guildId, firstDelay = 15 * 1000) {
  clearTimeout(timers.get(guildId));
  const tick = async () => {
    await runCycle(client, guildId).catch((e) => console.error('[catgunner] cycle error:', e));
    timers.set(guildId, setTimeout(tick, CYCLE_MS));
  };
  timers.set(guildId, setTimeout(tick, firstDelay));
}

function stopGuild(guildId) {
  clearTimeout(timers.get(guildId));
  timers.delete(guildId);
}

/** On startup: start a timer for every enabled server. */
async function rescheduleAll(client) {
  const configs = await CatGunnerConfig.find({ enabled: true }, { guildId: 1 }).lean().catch(() => []);
  for (const c of configs) scheduleGuild(client, c.guildId);
  return configs.length;
}

/* ------------------------------------------------------------------ enable / disable / refresh */

async function enable(guild) {
  const cfg = await getConfig(guild.id, { withPassword: true });
  if (!cfg) return { error: 'Set up the PlayFab login on the dashboard first.' };
  if (!hasCredentials(cfg)) return { error: 'Add your PlayFab email & password on the dashboard first.' };
  // Validate the credentials with a single real read before building anything.
  try {
    await new LeaderboardClient(credentials(cfg)).getTop100('stage', 'en');
  } catch (err) {
    return { error: `Couldn't sign in to PlayFab (${err.code || err.message}). Re-check the email & password on the dashboard.` };
  }
  const built = await ensureLayout(guild, cfg);
  if (built.error) return built;
  cfg.enabled = true;
  await cfg.save();
  return { category: built.category };
}

async function disable(guild, { deleteChannels = false } = {}) {
  const cfg = await getConfig(guild.id);
  if (cfg) {
    cfg.enabled = false;
    await cfg.save();
  }
  stopGuild(guild.id);
  if (deleteChannels && cfg) {
    for (const lang of LANGS) {
      const id = cfg.channels?.[lang]?.id;
      if (id) await guild.channels.fetch(id).then((c) => c?.delete().catch(() => null)).catch(() => null);
    }
    if (cfg.categoryId) await guild.channels.fetch(cfg.categoryId).then((c) => c?.delete().catch(() => null)).catch(() => null);
    await CatGunnerBoard.deleteMany({ guildId: guild.id });
    // Forget the removed layout so a later enable builds a fresh category/channels.
    const channels = channelsOf(cfg);
    for (const lang of LANGS) channels[lang].id = null;
    await CatGunnerConfig.updateOne({ guildId: guild.id }, { $set: { categoryId: null, channels } });
  }
  return { ok: true };
}

/** Live top-10 preview for the dashboard: real rows (formatRow) per mode for one language, or { error }. */
async function fetchPreview(guildId, lang, modes = Object.keys(BOARD_DEFAULTS)) {
  if (!LANGS.includes(lang)) return { error: 'Unknown language.' };
  const creds = credentials(await getConfig(guildId, { withPassword: true }));
  if (!creds) return { error: 'Save your PlayFab login first.' };
  const pf = new LeaderboardClient(creds);
  const boards = {};
  for (const mode of modes) {
    try {
      const { entries, version } = await pf.getTop100(mode, lang);
      boards[mode] = { version, total: entries.length, lines: entries.slice(0, PAGE_SIZE).map((e) => formatRow(e, mode)) };
    } catch (err) {
      return { error: `PlayFab fetch failed (${err.code || err.message}). Re-check the login.` };
    }
  }
  return { boards };
}

/** Rename the live category + channels to match the saved config (used after a dashboard Save). */
async function syncNames(guild, cfg) {
  if (!cfg) return;
  const rename = async (id, name, max = 100) => {
    if (!id || !name) return;
    const ch = guild.channels.cache.get(id) || (await guild.channels.fetch(id).catch(() => null));
    if (!ch || ch.name === name) return;
    // Channel renames are heavily rate-limited (2 / 10 min per channel). Don't let that hang the request:
    // start the rename, but wait at most a few seconds — if it's queued, it still applies in the background.
    const p = ch.setName(String(name).slice(0, max)).catch(() => null);
    await Promise.race([p, new Promise((r) => setTimeout(r, 4000))]);
  };
  await rename(cfg.categoryId, cfg.categoryName);
  const channels = channelsOf(cfg);
  for (const lang of LANGS) await rename(channels[lang].id, channels[lang].name);
}

/** Save credentials (owner, via dashboard). Password is encrypted at rest. */
async function saveCredentials(guildId, email, password) {
  const set = {};
  if (typeof email === 'string' && email.trim()) set.email = email.trim();
  if (typeof password === 'string' && password) set.password = secretBox.seal(password);
  if (!Object.keys(set).length) return { error: 'Enter an email and password.' };
  await CatGunnerConfig.updateOne({ guildId }, { $set: set }, { upsert: true });
  return { ok: true };
}

module.exports = {
  LANGS, LANG_LABEL, POST_ORDER, UPDATE_ORDER, MODE_LABEL, BOARD_DEFAULTS, SEQUENCE, PAGE_SIZE, CYCLE_MS, CYCLE_SECONDS,
  getConfig, channelsOf, boardAppearance, credentials, hasCredentials,
  formatRow, renderBoard, pageRow, handleCatGunnerButton, permissionOverwrites,
  fetchAndUpdate, ensureLayout, runCycle, scheduleGuild, stopGuild, rescheduleAll,
  enable, disable, saveCredentials, fetchPreview, syncNames
};
