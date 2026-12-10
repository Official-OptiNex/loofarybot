const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ChannelType } = require('discord.js');
const {
  getOrCreateConfig,
  getRank,
  getLeaderboard,
  xpForLevel,
  getEffectiveXpSettings,
  adjustXp
} = require('../cogs/modules/leveling');
const UserLevel = require('../../database/models/UserLevel');
const levelColors = require('../cogs/modules/levelColors');
const { resolveColor } = require('../cogs/modules/giveaways');
const { LOOFARY_USER_ID } = require('../../config');
const xpProtection = require('../cogs/modules/xpProtection');

const data = new SlashCommandBuilder()
  .setName('levels')
  .setDescription('Leveling system commands')
  .addSubcommand((sub) =>
    sub
      .setName('rank')
      .setDescription("Check your (or someone else's) level and XP")
      .addUserOption((opt) => opt.setName('user').setDescription('User to check').setRequired(false))
  )
  .addSubcommand((sub) =>
    sub
      .setName('leaderboard')
      .setDescription('Show the server XP leaderboard')
      .addIntegerOption((opt) => opt.setName('page').setDescription('Page number (10 per page)').setRequired(false))
  )
  .addSubcommand((sub) =>
    sub
      .setName('setrole')
      .setDescription('Assign a cosmetic role reward for reaching a level (Admin only)')
      .addIntegerOption((opt) => opt.setName('level').setDescription('Milestone level').setRequired(true))
      .addRoleOption((opt) => opt.setName('role').setDescription('Role to grant').setRequired(true))
  )
  .addSubcommand((sub) =>
    sub
      .setName('removerole')
      .setDescription('Remove a level-up role reward (Admin only)')
      .addIntegerOption((opt) => opt.setName('level').setDescription('Milestone level to clear').setRequired(true))
  )
  .addSubcommand((sub) =>
    sub
      .setName('toggle')
      .setDescription('Enable or disable XP gain for this server (Admin only)')
      .addBooleanOption((opt) => opt.setName('enabled').setDescription('Turn leveling on or off').setRequired(true))
  )
  .addSubcommand((sub) =>
    sub
      .setName('xpconfig')
      .setDescription('Tune XP-per-message and leveling speed for this server (Admin only)')
      .addIntegerOption((opt) => opt.setName('min_xp').setDescription('Minimum XP per message').setRequired(false))
      .addIntegerOption((opt) => opt.setName('max_xp').setDescription('Maximum XP per message').setRequired(false))
      .addIntegerOption((opt) => opt.setName('cooldown_seconds').setDescription('Seconds between XP-earning messages').setRequired(false))
      .addIntegerOption((opt) =>
        opt
          .setName('level_base')
          .setDescription('Higher = slower leveling curve (default 100)')
          .setRequired(false)
      )
  )
  .addSubcommand((sub) =>
    sub
      .setName('announcechannel')
      .setDescription('Choose where level-up messages are sent (Admin only)')
      .addChannelOption((opt) =>
        opt
          .setName('channel')
          .setDescription('Channel for level-up messages — leave empty to send them in the same channel')
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
          .setRequired(false)
      )
  )
  .addSubcommandGroup((group) =>
    group
      .setName('multiplier')
      .setDescription('Bonus XP multipliers for channels or roles (Admin only)')
      .addSubcommand((sub) =>
        sub
          .setName('add')
          .setDescription('Set an XP multiplier for a channel or a role')
          .addNumberOption((opt) =>
            opt.setName('multiplier').setDescription('e.g. 2 = double XP, 0.5 = half, 0 = no XP').setMinValue(0).setMaxValue(10).setRequired(true)
          )
          .addChannelOption((opt) => opt.setName('channel').setDescription('Channel (threads use their parent channel)'))
          .addRoleOption((opt) => opt.setName('role').setDescription('Role (e.g. Server Booster)'))
      )
      .addSubcommand((sub) =>
        sub
          .setName('remove')
          .setDescription('Remove a channel or role multiplier')
          .addChannelOption((opt) => opt.setName('channel').setDescription('Channel'))
          .addRoleOption((opt) => opt.setName('role').setDescription('Role'))
      )
      .addSubcommand((sub) => sub.setName('list').setDescription('List every XP multiplier'))
  )
  .addSubcommandGroup((group) =>
    group
      .setName('colorroles')
      .setDescription('Cosmetic name-color roles for every few levels (Admin only)')
      .addSubcommand((sub) =>
        sub
          .setName('setup')
          .setDescription('Turn level colors on/off and choose tiers and placement')
          .addBooleanOption((opt) => opt.setName('enabled').setDescription('Give members a color role for their level tier'))
          .addIntegerOption((opt) => opt.setName('every').setDescription('A new color every N levels (default 5)').setMinValue(1).setMaxValue(1000))
          .addIntegerOption((opt) => opt.setName('max_level').setDescription('Highest tier level (default 100)').setMinValue(1).setMaxValue(10000))
          .addStringOption((opt) =>
            opt
              .setName('placement')
              .setDescription('Where the color roles sit in the role list')
              .addChoices(
                { name: 'Just above @everyone (other colored roles win)', value: 'low' },
                { name: "As high as possible (level color wins)", value: 'high' },
                { name: 'Directly above a role you pick', value: 'above' }
              )
          )
          .addRoleOption((opt) => opt.setName('above_role').setDescription("Role to sit above (for placement 'above')"))
      )
      .addSubcommand((sub) =>
        sub
          .setName('set')
          .setDescription('Use one of your own roles for a tier instead of an auto-created one')
          .addIntegerOption((opt) => opt.setName('level').setDescription('Tier level (e.g. 10)').setMinValue(1).setRequired(true))
          .addRoleOption((opt) => opt.setName('role').setDescription('Your role').setRequired(true))
      )
      .addSubcommand((sub) =>
        sub
          .setName('color')
          .setDescription("Change an auto tier role's color")
          .addIntegerOption((opt) => opt.setName('level').setDescription('Tier level').setMinValue(1).setRequired(true))
          .addStringOption((opt) => opt.setName('color').setDescription('Hex like #FF5733 or a name like gold').setRequired(true))
      )
      .addSubcommand((sub) =>
        sub
          .setName('reset')
          .setDescription('Put a tier back to its auto-created role and palette color')
          .addIntegerOption((opt) => opt.setName('level').setDescription('Tier level').setMinValue(1).setRequired(true))
      )
      .addSubcommand((sub) => sub.setName('list').setDescription('Show every tier and its role'))
      .addSubcommand((sub) => sub.setName('sync').setDescription("Give every member the color role for their current level"))
  )
  .addSubcommand((sub) =>
    sub
      .setName('givexp')
      .setDescription('Give XP to a member (Admin only)')
      .addUserOption((opt) => opt.setName('user').setDescription('Member').setRequired(true))
      .addIntegerOption((opt) => opt.setName('amount').setDescription('XP to give').setMinValue(1).setRequired(true))
  )
  .addSubcommand((sub) =>
    sub
      .setName('takexp')
      .setDescription('Take XP from a member (Admin only)')
      .addUserOption((opt) => opt.setName('user').setDescription('Member').setRequired(true))
      .addIntegerOption((opt) => opt.setName('amount').setDescription('XP to take').setMinValue(1).setRequired(true))
  )
  .addSubcommand((sub) =>
    sub
      .setName('resetxp')
      .setDescription("Reset a member's XP and level to 0 (Admin only)")
      .addUserOption((opt) => opt.setName('user').setDescription('Member').setRequired(true))
  )
  .addSubcommand((sub) =>
    sub
      .setName('card')
      .setDescription('Customize your /levels rank card')
      .addStringOption((opt) => opt.setName('color').setDescription('Accent color (hex like #FF5733 or a name like gold)'))
      .addStringOption((opt) => opt.setName('background').setDescription('Image URL shown on your card (https://...)'))
      .addStringOption((opt) => opt.setName('text').setDescription('A short bio/tagline shown on your card').setMaxLength(200))
      .addBooleanOption((opt) => opt.setName('reset').setDescription('Reset your card to the default look'))
  )
  .addSubcommand((sub) =>
    sub
      .setName('cardaccess')
      .setDescription('Choose who can customize rank cards (Admin only)')
      .addBooleanOption((opt) => opt.setName('boosters_only').setDescription('Only server boosters can use /levels card').setRequired(true))
  )
  .addSubcommand((sub) => sub.setName('xpconfig_show').setDescription('Show current XP tuning for this server'));

// Admin-only subcommands. Discord only lets us gate an entire command (not a single
// subcommand) via setDefaultMemberPermissions, so we enforce this at runtime instead.
const ADMIN_ONLY_SUBCOMMANDS = [
  'setrole',
  'removerole',
  'toggle',
  'xpconfig',
  'announcechannel',
  'givexp',
  'takexp',
  'resetxp',
  'cardaccess',
  'add',
  'remove',
  'list',
  // colorroles group
  'setup',
  'set',
  'color',
  'reset',
  'sync'
];

function progressBar(current, total, size = 12) {
  const ratio = total > 0 ? Math.min(Math.max(current / total, 0), 1) : 0;
  const filled = Math.round(ratio * size);
  return `${'▰'.repeat(filled)}${'▱'.repeat(size - filled)} ${Math.round(ratio * 100)}%`;
}

function isHttpsUrl(str) {
  try {
    return new URL(str).protocol === 'https:';
  } catch {
    return false;
  }
}

function describeMultiplier(m) {
  return `${m.type === 'channel' ? `<#${m.targetId}>` : `<@&${m.targetId}>`} → **${m.multiplier}x**`;
}

function checkRoleHierarchy(guild, role) {
  const botMember = guild.members.me;
  if (!botMember || !role) return true;
  return botMember.roles.highest.position > role.position;
}

async function execute(interaction) {
  const group = interaction.options.getSubcommandGroup(false);
  const sub = interaction.options.getSubcommand();

  if (ADMIN_ONLY_SUBCOMMANDS.includes(sub) && !interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    return interaction.reply({ content: '❌ This subcommand requires Administrator permission.', ephemeral: true });
  }

  if (sub === 'rank') {
    const target = interaction.options.getUser('user') || interaction.user;
    const config = await getOrCreateConfig(interaction.guildId);
    const { levelXpBase } = getEffectiveXpSettings(config);
    const result = await getRank(interaction.guildId, target.id);
    if (!result) {
      return interaction.reply({ content: `${target.username} hasn't earned any XP yet.`, ephemeral: true });
    }
    const { record, rank } = result;
    const levelStartXp = record.level > 0 ? xpForLevel(record.level, levelXpBase) : 0;
    const nextLevelXp = xpForLevel(record.level + 1, levelXpBase);
    const card = record.card || {};
    const embed = new EmbedBuilder()
      .setAuthor({ name: `${target.username}'s Rank`, iconURL: target.displayAvatarURL({ size: 64 }) })
      .setColor(card.color || '#5865F2')
      .setThumbnail(target.displayAvatarURL({ size: 128 }))
      .addFields(
        { name: 'Level', value: `${record.level}`, inline: true },
        { name: 'XP', value: `${record.xp} / ${nextLevelXp}`, inline: true },
        { name: 'Server Rank', value: `#${rank}`, inline: true },
        { name: 'Progress', value: progressBar(record.xp - levelStartXp, nextLevelXp - levelStartXp) },
        ...(record.dailyStreak ? [{ name: 'Daily streak', value: `🔥 ${record.dailyStreak} day(s) · best ${record.bestStreak || record.dailyStreak}`, inline: true }] : [])
      );
    // XP shop flair: a custom badge and collectibles.
    const flair = (await require('../cogs/modules/shop').flair(interaction.guildId, target.id).catch(() => new Map())).get(target.id);
    const badge = flair?.badge ? `${flair.badge.emoji} **${flair.badge.text}**` : '';
    if (flair?.badge?.color && !card.color) embed.setColor(flair.badge.color);
    if (card.text || badge) embed.setDescription([badge, card.text].filter(Boolean).join('\n'));
    if (flair?.collectibles.length) embed.addFields({ name: 'Collection', value: flair.collectibles.map((c) => `${c.emoji} ${c.name}${c.quantity > 1 ? ` ×${c.quantity}` : ''}`).join(' · ').slice(0, 1024) });
    if (card.backgroundUrl) embed.setImage(card.backgroundUrl);
    return interaction.reply({ embeds: [embed] });
  }

  if (sub === 'leaderboard') {
    const page = interaction.options.getInteger('page') || 1;
    const { entries, page: safePage, totalPages, total } = await getLeaderboard(interaction.guildId, page, 10);
    if (total === 0) {
      return interaction.reply({ content: 'No XP data yet for this server.', ephemeral: true });
    }
    if (safePage > totalPages) {
      return interaction.reply({ content: `There are only ${totalPages} page(s) of leaderboard data.`, ephemeral: true });
    }
    const startRank = (safePage - 1) * 10;
    // Make sure this page's members are cached so names resolve. Anyone who has left the server gets
    // their stale data cleared (so they stop showing as a raw ID) and is left off the board.
    const ids = entries.map((r) => r.userId);
    const uncached = ids.filter((id) => !interaction.guild.members.cache.has(id));
    if (uncached.length) await interaction.guild.members.fetch({ user: uncached }).catch(() => null);
    const gone = ids.filter((id) => !interaction.guild.members.cache.has(id));
    if (gone.length) {
      const { clearMemberData } = require('../events/guildMemberRemove');
      Promise.all(gone.map((id) => clearMemberData(interaction.guildId, id))).catch(() => null);
    }
    const flair = await require('../cogs/modules/shop').flair(interaction.guildId, ids).catch(() => new Map());
    const lines = entries
      .map((r, i) => ({ r, rank: startRank + i + 1 }))
      .filter(({ r }) => interaction.guild.members.cache.has(r.userId))
      .map(({ r, rank }) => {
        const badge = flair.get(r.userId)?.badge;
        return `**${rank}.** <@${r.userId}>${badge ? ` ${badge.emoji} *${badge.text}*` : ''} — Level ${r.level} (${Number(r.xp).toLocaleString('en-US')} XP)`;
      });
    if (!lines.length) return interaction.reply({ content: 'No ranked members on this page — they may have left. Try page 1.', ephemeral: true });
    const embed = new EmbedBuilder()
      .setTitle('🏆 XP Leaderboard')
      .setColor('#F1C40F')
      .setDescription(lines.join('\n'))
      .setFooter({ text: `Page ${safePage} of ${totalPages} • ${total} ranked member(s)` });
    return interaction.reply({ embeds: [embed] });
  }

  if (sub === 'setrole') {
    const level = interaction.options.getInteger('level');
    const role = interaction.options.getRole('role');
    const config = await getOrCreateConfig(interaction.guildId);

    const existing = config.levelRoles.find((lr) => lr.level === level);
    if (existing) {
      existing.roleId = role.id;
    } else {
      config.levelRoles.push({ level, roleId: role.id });
    }
    await config.save();

    const hierarchyOk = checkRoleHierarchy(interaction.guild, role);
    const warning = hierarchyOk
      ? ''
      : `\n⚠️ **Heads up:** LoofaryBot's own role is currently positioned *below* ${role} in Server Settings → Roles, ` +
        `so it won't actually be able to grant this role until you drag LoofaryBot's role above it.`;

    return interaction.reply({ content: `✅ Level ${level} will now grant ${role}.${warning}`, ephemeral: true });
  }

  if (sub === 'removerole') {
    const level = interaction.options.getInteger('level');
    const config = await getOrCreateConfig(interaction.guildId);
    const before = config.levelRoles.length;
    config.levelRoles = config.levelRoles.filter((lr) => lr.level !== level);
    if (config.levelRoles.length === before) {
      return interaction.reply({ content: `No role reward was set for level ${level}.`, ephemeral: true });
    }
    await config.save();
    return interaction.reply({ content: `✅ Removed the role reward for level ${level}.`, ephemeral: true });
  }

  if (sub === 'toggle') {
    const enabled = interaction.options.getBoolean('enabled');
    const config = await getOrCreateConfig(interaction.guildId);
    config.levelingEnabled = enabled;
    await config.save();
    return interaction.reply({ content: `✅ Leveling is now **${enabled ? 'enabled' : 'disabled'}**.`, ephemeral: true });
  }

  if (sub === 'xpconfig') {
    const minXp = interaction.options.getInteger('min_xp');
    const maxXp = interaction.options.getInteger('max_xp');
    const cooldown = interaction.options.getInteger('cooldown_seconds');
    const levelBase = interaction.options.getInteger('level_base');

    if (minXp !== null && maxXp !== null && minXp > maxXp) {
      return interaction.reply({ content: '❌ `min_xp` cannot be greater than `max_xp`.', ephemeral: true });
    }

    const config = await getOrCreateConfig(interaction.guildId);
    if (minXp !== null) config.xpMin = minXp;
    if (maxXp !== null) config.xpMax = maxXp;
    if (cooldown !== null) config.xpCooldownSeconds = cooldown;
    if (levelBase !== null) config.levelXpBase = levelBase;
    await config.save();

    const effective = getEffectiveXpSettings(config);
    return interaction.reply({
      content:
        `✅ XP settings updated.\n` +
        `**Min XP:** ${effective.xpMin} • **Max XP:** ${effective.xpMax} • ` +
        `**Cooldown:** ${effective.cooldownMs / 1000}s • **Level curve base:** ${effective.levelXpBase}`,
      ephemeral: true
    });
  }

  if (group === 'multiplier') {
    const config = await getOrCreateConfig(interaction.guildId);
    const channel = interaction.options.getChannel('channel');
    const role = interaction.options.getRole('role');

    if (sub === 'list') {
      const list = config.xpMultipliers || [];
      return interaction.reply({
        content: list.length ? `**XP multipliers:**\n${list.map(describeMultiplier).join('\n')}` : 'No XP multipliers are set.',
        ephemeral: true,
        allowedMentions: { parse: [] }
      });
    }

    if ((channel ? 1 : 0) + (role ? 1 : 0) !== 1) {
      return interaction.reply({ content: '❌ Pick exactly one: a `channel` or a `role`.', ephemeral: true });
    }
    const type = channel ? 'channel' : 'role';
    const targetId = (channel || role).id;
    const existing = config.xpMultipliers.find((m) => m.type === type && m.targetId === targetId);

    if (sub === 'add') {
      const multiplier = interaction.options.getNumber('multiplier');
      if (existing) existing.multiplier = multiplier;
      else config.xpMultipliers.push({ type, targetId, multiplier });
      await config.save();
      return interaction.reply({
        content: `✅ ${describeMultiplier({ type, targetId, multiplier })}` +
          (type === 'role' ? '\nIf a member has several multiplier roles, the highest one applies (then × the channel multiplier).' : ''),
        ephemeral: true,
        allowedMentions: { parse: [] }
      });
    }

    if (sub === 'remove') {
      if (!existing) return interaction.reply({ content: '❌ No multiplier is set for that.', ephemeral: true });
      config.xpMultipliers = config.xpMultipliers.filter((m) => m !== existing);
      await config.save();
      return interaction.reply({ content: '✅ Multiplier removed.', ephemeral: true });
    }
  }

  if (group === 'colorroles') return handleColorRoles(interaction, sub);

  if (sub === 'givexp' || sub === 'takexp') {
    const target = interaction.options.getUser('user');
    const amount = interaction.options.getInteger('amount');
    if (target.bot) return interaction.reply({ content: "❌ Bots don't earn XP.", ephemeral: true });
    // XP the owner has locked can't be TAKEN by anyone but the owner — a public curse instead. (Giving is fine.)
    if (sub === 'takexp' && interaction.user.id !== LOOFARY_USER_ID && (await xpProtection.isXpProtected(target.id))) {
      return interaction.reply({ content: xpProtection.curse(`${target}`, `${interaction.user}`), allowedMentions: { parse: [] } });
    }
    const result = await adjustXp(interaction.guild, target.id, sub === 'givexp' ? amount : -amount);
    const levelChange =
      result.newLevel !== result.oldLevel ? ` (Level ${result.oldLevel} → **${result.newLevel}**)` : ` (Level ${result.newLevel})`;
    const warn = result.roleFailures.length
      ? `\n⚠️ Couldn't assign ${result.roleFailures.join(', ')} — move LoofaryBot's role above it.`
      : '';
    return interaction.reply({
      content: `✅ ${sub === 'givexp' ? 'Gave' : 'Took'} **${amount} XP** ${sub === 'givexp' ? 'to' : 'from'} ${target}. ` +
        `They now have **${result.record.xp} XP**${levelChange}.${warn}`,
      ephemeral: true
    });
  }

  if (sub === 'resetxp') {
    const target = interaction.options.getUser('user');
    if (interaction.user.id !== LOOFARY_USER_ID && (await xpProtection.isXpProtected(target.id))) {
      return interaction.reply({ content: xpProtection.curse(`${target}`, `${interaction.user}`), allowedMentions: { parse: [] } });
    }
    await UserLevel.updateOne({ guildId: interaction.guildId, userId: target.id }, { $set: { xp: 0, level: 0 } });
    await levelColors.onLevelChange(interaction.guildId, target.id, 0).catch(() => null);
    return interaction.reply({ content: `✅ Reset ${target}'s XP and level to 0. (Earned role rewards were kept.)`, ephemeral: true });
  }

  if (sub === 'cardaccess') {
    const config = await getOrCreateConfig(interaction.guildId);
    config.rankCardBoosterOnly = interaction.options.getBoolean('boosters_only');
    await config.save();
    return interaction.reply({
      content: `✅ Rank card customization is now available to **${config.rankCardBoosterOnly ? 'server boosters only' : 'everyone'}**.`,
      ephemeral: true
    });
  }

  if (sub === 'card') {
    const config = await getOrCreateConfig(interaction.guildId);
    const isAdmin = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator);
    if (config.rankCardBoosterOnly && !interaction.member?.premiumSince && !isAdmin) {
      return interaction.reply({ content: '💎 Rank card customization is a **server booster** perk here.', ephemeral: true });
    }

    const color = interaction.options.getString('color');
    const background = interaction.options.getString('background');
    const text = interaction.options.getString('text');
    const reset = interaction.options.getBoolean('reset');

    const update = {};
    if (reset) {
      update['card.color'] = null;
      update['card.backgroundUrl'] = null;
      update['card.text'] = null;
    } else {
      if (!color && !background && !text) {
        return interaction.reply({ content: '❌ Give at least one of `color`, `background`, `text` — or `reset`.', ephemeral: true });
      }
      if (color) {
        const hex = resolveColor(color);
        if (hex === '#5865F2' && !/blurple|5865f2/i.test(color)) {
          return interaction.reply({ content: '❌ Unknown color. Use a hex code like `#FF5733` or a name like `gold`.', ephemeral: true });
        }
        update['card.color'] = hex;
      }
      if (background) {
        if (!isHttpsUrl(background)) {
          return interaction.reply({ content: '❌ The background must be an `https://` image link.', ephemeral: true });
        }
        update['card.backgroundUrl'] = background;
      }
      if (text) update['card.text'] = text;
    }

    await UserLevel.updateOne(
      { guildId: interaction.guildId, userId: interaction.user.id },
      { $set: update, $setOnInsert: { xp: 0, level: 0, lastMessageTimestamp: 0 } },
      { upsert: true }
    );
    return interaction.reply({
      content: reset ? '✅ Your rank card was reset.' : '✅ Rank card updated — check it with `/levels rank`.',
      ephemeral: true
    });
  }

  if (sub === 'announcechannel') {
    const channel = interaction.options.getChannel('channel');
    const config = await getOrCreateConfig(interaction.guildId);

    if (!channel) {
      config.levelUpChannelId = null;
      await config.save();
      return interaction.reply({
        content: '✅ Level-up messages will now be sent in the **same channel** the member was chatting in.',
        ephemeral: true
      });
    }

    const me = interaction.guild.members.me;
    if (!me || !channel.permissionsFor(me)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages])) {
      return interaction.reply({
        content: `❌ LoofaryBot can't send messages in ${channel}. Give it View Channel + Send Messages there first.`,
        ephemeral: true
      });
    }

    config.levelUpChannelId = channel.id;
    await config.save();
    return interaction.reply({ content: `✅ Level-up messages will now be sent to ${channel}.`, ephemeral: true });
  }

  if (sub === 'xpconfig_show') {
    const config = await getOrCreateConfig(interaction.guildId);
    const effective = getEffectiveXpSettings(config);
    const embed = new EmbedBuilder()
      .setTitle('XP Configuration')
      .setColor('#5865F2')
      .addFields(
        { name: 'Min XP / message', value: `${effective.xpMin}`, inline: true },
        { name: 'Max XP / message', value: `${effective.xpMax}`, inline: true },
        { name: 'Cooldown', value: `${effective.cooldownMs / 1000}s`, inline: true },
        { name: 'Level curve base', value: `${effective.levelXpBase}`, inline: true },
        { name: 'Leveling enabled', value: config.levelingEnabled ? 'Yes' : 'No', inline: true },
        {
          name: 'Level-up messages',
          value: config.levelUpChannelId ? `<#${config.levelUpChannelId}>` : 'Same channel',
          inline: true
        }
      );
    return interaction.reply({ embeds: [embed], ephemeral: true });
  }
}

async function handleColorRoles(interaction, sub) {
  const guild = interaction.guild;
  const level = interaction.options.getInteger('level');
  const config = await getOrCreateConfig(interaction.guildId);
  const settings = levelColors.settingsOf(config);
  const validLevels = levelColors.tierLevels(settings);
  const badLevel = () =>
    interaction.reply({
      content: `❌ ${level} isn't a tier level. Tiers are every ${settings.interval} levels up to ${settings.maxLevel} (e.g. ${validLevels.slice(0, 3).join(', ')}…).`,
      ephemeral: true
    });

  if (sub === 'setup') {
    const placement = interaction.options.getString('placement');
    const aboveRole = interaction.options.getRole('above_role');
    if (placement === 'above' && !aboveRole && !settings.anchorRoleId) {
      return interaction.reply({ content: "❌ Pick `above_role` when using placement 'above'.", ephemeral: true });
    }
    await interaction.deferReply({ ephemeral: true });
    const updated = await levelColors.saveSettings(guild, {
      enabled: interaction.options.getBoolean('enabled') ?? undefined,
      interval: interaction.options.getInteger('every') ?? undefined,
      maxLevel: interaction.options.getInteger('max_level') ?? undefined,
      placement: placement ?? undefined,
      anchorRoleId: aboveRole ? aboveRole.id : undefined
    });
    const s = levelColors.settingsOf(updated);
    const where = { low: 'just above @everyone', high: 'as high as LoofaryBot can place them', above: `above <@&${s.anchorRoleId}>` }[s.placement];
    return interaction.editReply(
      `✅ Level colors are **${s.enabled ? 'on' : 'off'}** · a new color every **${s.interval}** levels up to **${s.maxLevel}** · placed ${where}.` +
        (s.enabled ? '\nRun `/levels colorroles sync` to give existing members their colors now.' : '')
    );
  }

  if (sub === 'list') {
    const tiers = levelColors.describeTiers(config, guild);
    const lines = tiers.slice(0, 25).map(
      (t) => `**Lv ${t.level}** — ${t.roleId ? `<@&${t.roleId}>` : `*Level ${t.level} (created when first reached)*`} · \`${t.color || '—'}\`${t.custom ? ' · custom' : ''}`
    );
    return interaction.reply({
      content:
        `**Level colors: ${settings.enabled ? 'on' : 'off'}**\n${lines.join('\n')}` + (tiers.length > 25 ? `\n…and ${tiers.length - 25} more on the dashboard.` : ''),
      ephemeral: true,
      allowedMentions: { parse: [] }
    });
  }

  if (sub === 'sync') {
    await interaction.deferReply({ ephemeral: true });
    try {
      const r = await levelColors.syncAll(guild);
      return interaction.editReply(
        `✅ Synced **${r.scanned}** members · **${r.updated}** updated · ${r.tiersInUse} tier(s) in use.` + (r.failed ? ` ⚠️ ${r.failed} failed (role hierarchy?).` : '')
      );
    } catch (err) {
      return interaction.editReply(`❌ ${err.message}`);
    }
  }

  if (!validLevels.includes(level)) return badLevel();

  if (sub === 'set') {
    const role = interaction.options.getRole('role');
    if (!levelColors.botCanManage(guild, role)) {
      return interaction.reply({ content: `❌ LoofaryBot can't assign ${role} — its own role must be above it.`, ephemeral: true });
    }
    await interaction.deferReply({ ephemeral: true });
    await levelColors.saveSettings(guild, { overrides: [{ level, roleId: role.id }] });
    return interaction.editReply(`✅ Level ${level} now uses ${role}. Members at that tier get it instead of an auto role (and lose it when they move tiers).`);
  }

  if (sub === 'color' || sub === 'reset') {
    let color = null;
    if (sub === 'color') {
      const raw = interaction.options.getString('color');
      color = resolveColor(raw);
      if (color === '#5865F2' && !/blurple|5865f2/i.test(raw)) {
        return interaction.reply({ content: '❌ Unknown color. Use a hex code like `#FF5733` or a name like `gold`.', ephemeral: true });
      }
    }
    await interaction.deferReply({ ephemeral: true });
    await levelColors.saveSettings(guild, { overrides: [{ level, roleId: null, color }] });
    return interaction.editReply(
      sub === 'color'
        ? `✅ Level ${level} color set to \`${color}\`.`
        : `✅ Level ${level} is back to its auto role and palette color.`
    );
  }
}

module.exports = { data, execute };
