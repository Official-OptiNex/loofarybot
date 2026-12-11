// /catgunner — bot-owner controls for the Cat Gunner leaderboards. Credentials, channel names and
// appearance are configured on the dashboard; this just turns it on/off, checks status, or forces a
// refresh. See cogs/modules/catGunner.js.
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { LOOFARY_USER_ID, REDIRECT_URI } = require('../../config');
const cg = require('../cogs/modules/catGunner');

const dashLink = (guildId) => {
  try {
    return `${new URL(REDIRECT_URI).origin}/dashboard/${guildId}/catgunner`;
  } catch {
    return null;
  }
};

const data = new SlashCommandBuilder()
  .setName('catgunner')
  .setDescription('Cat Gunner leaderboards (bot owner)')
  .setDMPermission(false)
  .addSubcommand((s) => s.setName('enable').setDescription('Build the channels and start the 2-hour updates'))
  .addSubcommand((s) =>
    s
      .setName('disable')
      .setDescription('Stop the updates')
      .addBooleanOption((o) => o.setName('delete_channels').setDescription('Also delete the category and channels'))
  )
  .addSubcommand((s) => s.setName('status').setDescription('Show whether it’s on, and where'))
  .addSubcommand((s) => s.setName('refresh').setDescription('Refresh all boards now (doesn’t reset the 2-hour timer)'));

async function execute(interaction, client) {
  if (interaction.user.id !== LOOFARY_USER_ID) {
    return interaction.reply({ content: '❌ That’s a bot-owner command.', ephemeral: true });
  }
  const sub = interaction.options.getSubcommand();
  const link = dashLink(interaction.guildId);

  if (sub === 'status') {
    const cfg = await cg.getConfig(interaction.guildId);
    const chans = cg.channelsOf(cfg || {});
    const where = cg.LANGS.map((l) => (chans[l].id ? `<#${chans[l].id}>` : `*${chans[l].name}* (not built)`)).join(' · ');
    const embed = new EmbedBuilder()
      .setColor(cfg?.enabled ? '#2ECC71' : '#95A5A6')
      .setTitle('🏆 Cat Gunner leaderboards')
      .setDescription(
        `**Status:** ${cfg?.enabled ? '🟢 On' : '⚪ Off'}\n` +
          `**PlayFab login:** ${cg.hasCredentials(await cg.getConfig(interaction.guildId, { withPassword: true })) ? '✅ saved' : '❌ not set'}\n` +
          `**Channels:** ${where}\n` +
          (link ? `**Configure:** ${link}` : '')
      );
    return interaction.reply({ embeds: [embed], ephemeral: true });
  }

  if (sub === 'disable') {
    const del = interaction.options.getBoolean('delete_channels') || false;
    await interaction.deferReply({ ephemeral: true });
    await cg.disable(interaction.guild, { deleteChannels: del });
    return interaction.editReply({ content: del ? '🛑 Stopped and removed the Cat Gunner channels.' : '🛑 Stopped the Cat Gunner updates (channels kept).' });
  }

  if (sub === 'refresh') {
    const cfg = await cg.getConfig(interaction.guildId);
    if (!cfg?.enabled) return interaction.reply({ content: '❌ It isn’t enabled here. Run `/catgunner enable` first.', ephemeral: true });
    await interaction.reply({ content: '🔄 Refreshing all boards now — they update ~10s apart, so give it a minute.', ephemeral: true });
    cg.runCycle(client, interaction.guildId).catch(() => null);
    return;
  }

  // enable
  await interaction.deferReply({ ephemeral: true });
  const res = await cg.enable(interaction.guild);
  if (res.error) return interaction.editReply({ content: `❌ ${res.error}` });
  cg.scheduleGuild(client, interaction.guildId, 3000); // first refresh in a moment
  return interaction.editReply({ content: `✅ Cat Gunner leaderboards are live under **${interaction.guild.channels.cache.get(res.category.id)?.name || 'the category'}**. First refresh is starting now.` });
}

module.exports = { data, execute };
