// Cat Gunner dashboard tab (bot-owner only): link the PlayFab login, name the category/channels, style
// each board, preview it, and turn the leaderboards on/off. See bot/cogs/modules/catGunner.js.
const express = require('express');
const cg = require('../../bot/cogs/modules/catGunner');
const { requireAuth, requireGuildAccess, requireOwner } = require('../utils/authMiddleware');
const { auditTrail } = require('../utils/audit');

const router = express.Router();
const owner = [requireAuth, requireGuildAccess, requireOwner];

// Config safe to send to the browser — never the password, only whether one is saved.
function publicConfig(cfg) {
  const boards = {};
  for (const mode of Object.keys(cg.BOARD_DEFAULTS)) boards[mode] = cg.boardAppearance(cfg || {}, mode);
  return {
    enabled: !!(cfg && cfg.enabled),
    hasCredentials: cg.hasCredentials(cfg),
    email: (cfg && cfg.email) || '',
    categoryName: (cfg && cfg.categoryName) || '🏆 Cat Gunner Leaderboards',
    channels: cg.channelsOf(cfg || {}),
    boards,
    defaults: cg.BOARD_DEFAULTS,
    langLabels: cg.LANG_LABEL,
    modeLabels: cg.MODE_LABEL,
    postOrder: cg.POST_ORDER
  };
}

async function loadConfig(guildId) {
  return cg.getConfig(guildId, { withPassword: true });
}

router.get('/:guildId/catgunner', ...owner, async (req, res) => {
  try {
    const client = req.app.locals.discordClient;
    const me = req.guild.members.me;
    const bot = { name: me?.displayName || client.user.username, avatarUrl: me?.displayAvatarURL({ size: 64 }) || client.user.displayAvatarURL({ size: 64 }) };
    res.render('catGunner', { guild: req.guild, bot, config: publicConfig(await loadConfig(req.guild.id)) });
  } catch (err) {
    console.error('Cat Gunner page failed:', err);
    res.status(500).send('The Cat Gunner page failed to load — please try again. (The error is in the bot logs.)');
  }
});

router.get('/:guildId/catgunner/data', ...owner, async (req, res) => {
  res.json({ ok: true, config: publicConfig(await loadConfig(req.guild.id)) });
});

// Save the PlayFab login (password is encrypted at rest; never echoed back).
router.post('/:guildId/catgunner/credentials', ...owner, auditTrail, async (req, res) => {
  const result = await cg.saveCredentials(req.guild.id, String(req.body.email || ''), String(req.body.password || ''));
  if (result.error) return res.status(400).json({ ok: false, error: result.error });
  res.locals.audit = { section: 'Cat Gunner', action: 'Saved the PlayFab login', detail: '' };
  res.json({ ok: true, config: publicConfig(await loadConfig(req.guild.id)) });
});

// Save the layout + appearance (category name, channel names, per-board title/emoji/color).
router.post('/:guildId/catgunner/config', ...owner, auditTrail, async (req, res) => {
  const b = req.body || {};
  const set = {};
  if (typeof b.categoryName === 'string' && b.categoryName.trim()) set.categoryName = b.categoryName.trim().slice(0, 100);
  if (b.channels && typeof b.channels === 'object') {
    const channels = cg.channelsOf(await loadConfig(req.guild.id) || {});
    for (const lang of cg.LANGS) {
      const name = b.channels[lang]?.name;
      if (typeof name === 'string' && name.trim()) {
        // Keep emojis and non-Latin letters (so you can paste 🔥 or 한글); just drop control
        // chars, lowercase Latin, and turn spaces into hyphens like Discord does anyway.
        const cleaned = name.replace(/[\u0000-\u001F\u007F]/g, '').trim().toLowerCase().replace(/\s+/g, '-').slice(0, 90);
        if (cleaned) channels[lang].name = cleaned;
      }
    }
    set.channels = channels;
  }
  if (b.boards && typeof b.boards === 'object') {
    const boards = {};
    for (const mode of Object.keys(cg.BOARD_DEFAULTS)) {
      const v = b.boards[mode] || {};
      boards[mode] = {
        title: String(v.title || '').trim().slice(0, 80),
        emoji: String(v.emoji || '').trim().slice(0, 32),
        color: /^#[0-9a-fA-F]{6}$/.test(v.color || '') ? v.color : cg.BOARD_DEFAULTS[mode].color
      };
    }
    set.boards = boards;
  }
  if (!Object.keys(set).length) return res.status(400).json({ ok: false, error: 'Nothing to save.' });
  const CatGunnerConfig = require('../../database/models/CatGunnerConfig');
  await CatGunnerConfig.updateOne({ guildId: req.guild.id }, { $set: set }, { upsert: true });
  const fresh = await loadConfig(req.guild.id);
  // If the channels already exist, rename them live to match (category + channel names).
  if (set.categoryName || set.channels) await cg.syncNames(req.guild, fresh).catch(() => null);
  res.locals.audit = { section: 'Cat Gunner', action: 'Updated the layout / appearance', detail: '' };
  res.json({ ok: true, config: publicConfig(fresh) });
});

router.post('/:guildId/catgunner/enable', ...owner, auditTrail, async (req, res) => {
  const result = await cg.enable(req.guild);
  if (result.error) return res.status(400).json({ ok: false, error: result.error });
  cg.scheduleGuild(req.app.locals.discordClient, req.guild.id, 3000);
  res.locals.audit = { section: 'Cat Gunner', action: 'Enabled the leaderboards', detail: '' };
  res.json({ ok: true, config: publicConfig(await loadConfig(req.guild.id)) });
});

router.post('/:guildId/catgunner/disable', ...owner, auditTrail, async (req, res) => {
  await cg.disable(req.guild, { deleteChannels: !!req.body.deleteChannels });
  res.locals.audit = { section: 'Cat Gunner', action: req.body.deleteChannels ? 'Disabled + removed channels' : 'Disabled the leaderboards', detail: '' };
  res.json({ ok: true, config: publicConfig(await loadConfig(req.guild.id)) });
});

// Live preview: fetch the real top-10 per board for one language (owner). Does real PlayFab calls.
router.post('/:guildId/catgunner/preview', ...owner, async (req, res) => {
  const result = await cg.fetchPreview(req.guild.id, String(req.body.lang || 'en'));
  if (result.error) return res.status(400).json({ ok: false, error: result.error });
  res.json({ ok: true, boards: result.boards });
});

router.post('/:guildId/catgunner/refresh', ...owner, async (req, res) => {
  const cfg = await cg.getConfig(req.guild.id);
  if (!cfg?.enabled) return res.status(400).json({ ok: false, error: 'Enable it first.' });
  cg.runCycle(req.app.locals.discordClient, req.guild.id).catch(() => null);
  res.json({ ok: true });
});

module.exports = router;
