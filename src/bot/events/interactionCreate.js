const { handleButtonInteraction } = require('../cogs/modules/giveaways');
const { handleGambleButton, handleControlsButton } = require('../cogs/modules/gambling');
const { handleRoleButton, handleRoleSelect } = require('../cogs/modules/reactionRoles');
const { handleVote } = require('../cogs/modules/polls');
const { handleHelpSelect } = require('../cogs/modules/help');
const { reportError } = require('../utils/errorReporter');
const { isDbUnavailable } = require('../../database/db');
const honeypotCommand = require('../commands/honeypot');
const giveawayForm = require('../cogs/modules/giveawayForm');
const { handleTicketButton, handleTicketModal } = require('../cogs/modules/tickets');
const { handleDropButton } = require('../cogs/modules/chatDrops');

// Routes a component's customId to its feature by prefix.
function routeButton(interaction) {
  const id = interaction.customId;
  if (id.startsWith('gm:') || id.startsWith('hl:') || id.startsWith('bj:')) return handleGambleButton(interaction);
  if (id.startsWith('gctl:')) return handleControlsButton(interaction); // re-send dismissed game controls
  if (id.startsWith('rr:')) return handleRoleButton(interaction);
  if (id.startsWith('poll:')) return handleVote(interaction);
  if (id.startsWith('tk:')) return handleTicketButton(interaction); // support tickets
  if (id.startsWith('nm:')) return require('../cogs/modules/newMember').handleNewMemberButton(interaction); // "New here?" private message
  if (id.startsWith('calc:')) return require('../commands/calculate').handleCalcButton(interaction); // /calculate panel
  if (id.startsWith('gch:')) return require('../cogs/modules/guideApprovals').handleChangeButton(interaction); // guide change approvals
  if (id.startsWith('ap:')) return require('../cogs/modules/applications').handleApplicationButton(interaction); // applications
  if (id.startsWith('shop:')) return require('../cogs/modules/shop').handleShopInteraction(interaction); // XP shop
  if (id.startsWith('idle:')) return require('../cogs/modules/idleGame').handleIdleInteraction(interaction); // Bubble Factory idle game
  if (id.startsWith('xpd:')) return handleDropButton(interaction); // chat XP drops
  if (id.startsWith('gwd:')) return giveawayForm.handleDraftButton(interaction, interaction.client); // /loof create form
  if (id.startsWith('cg:')) return require('../cogs/modules/catGunner').handleCatGunnerButton(interaction); // Cat Gunner leaderboard paging
  return handleButtonInteraction(interaction); // giveaways & drops
}

module.exports = function registerInteractionCreateEvent(client) {
  client.on('interactionCreate', async (interaction) => {
    try {
      if (interaction.isButton()) {
        return await routeButton(interaction);
      }

      if (interaction.isStringSelectMenu()) {
        if (interaction.customId === 'rrsel') return await handleRoleSelect(interaction);
        if (interaction.customId === 'help_cat') return await handleHelpSelect(interaction);
        if (interaction.customId.startsWith('shop:')) return await require('../cogs/modules/shop').handleShopInteraction(interaction);
        return;
      }

      if (interaction.isModalSubmit()) {
        if (interaction.customId.startsWith('hpembed_modal:')) return await honeypotCommand.handleModalSubmit(interaction, client);
        if (interaction.customId.startsWith('gwd:')) return await giveawayForm.handleDraftModal(interaction);
        if (interaction.customId.startsWith('tkm:')) return await handleTicketModal(interaction);
        if (interaction.customId.startsWith('calcm:')) return await require('../commands/calculate').handleCalcModal(interaction);
        if (interaction.customId.startsWith('gchm:')) return await require('../cogs/modules/guideApprovals').handleChangeModal(interaction);
        if (interaction.customId.startsWith('apm:')) return await require('../cogs/modules/applications').handleApplicationModal(interaction);
        if (interaction.customId.startsWith('shop:')) return await require('../cogs/modules/shop').handleShopInteraction(interaction);
        return;
      }

      if (interaction.isAutocomplete()) {
        const command = client.commands.get(interaction.commandName);
        if (command?.autocomplete) await command.autocomplete(interaction, client);
        else await interaction.respond([]);
        return;
      }

      if (!interaction.isChatInputCommand()) return;

      const command = client.commands.get(interaction.commandName);
      if (!command) return;

      require('../cogs/modules/serverLogs').logCommand(interaction).catch(() => null); // Logs → Slash commands used
      await command.execute(interaction, client);
    } catch (err) {
      const label = interaction.isChatInputCommand?.()
        ? `/${interaction.commandName}${interaction.options.getSubcommand(false) ? ' ' + interaction.options.getSubcommand(false) : ''} failed`
        : `${interaction.customId ? `Component "${interaction.customId.split(':')[0]}"` : 'Interaction'} failed`;
      reportError(err, { guildId: interaction.guildId, context: label });
      if (interaction.isAutocomplete()) return; // autocomplete can't show an error message
      // A momentary database blip (free-tier Atlas drops an idle connection now and then) isn't a bug —
      // tell people to just try again rather than showing a scary "internal error".
      const msg = isDbUnavailable(err)
        ? '⏳ The database is catching its breath — please try that again in a few seconds.'
        : '⚠️ An internal error occurred while processing your command.';
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({ content: msg, ephemeral: true }).catch(() => null);
      } else if (interaction.deferred && !interaction.replied) {
        await interaction.editReply({ content: msg }).catch(() => null);
      }
    }
  });
};
