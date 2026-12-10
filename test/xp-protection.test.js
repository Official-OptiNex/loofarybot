// XP protection: the bot owner can lock a member's XP so admins can't take or reset it. Blocked attempts
// by non-owners get a public "curse" instead; the owner can still manage; giving XP is never blocked;
// voluntary loss (gambling) is untouched because the guard lives in the admin commands, not adjustXp.
process.env.TOKEN = 'x';
process.env.CLIENT_ID = '123';
process.env.MONGODB_URI = 'mongodb://x';
const root = require('path').join(__dirname, '..') + '/';
const assert = require('assert');
const { store } = require('./helpers/memstore');
const XpProtection = require(root + 'src/database/models/XpProtection');
const UserLevel = require(root + 'src/database/models/UserLevel');
const GuildConfig = require(root + 'src/database/models/GuildConfig');
store(XpProtection); store(UserLevel); store(GuildConfig);
const xp = require(root + 'src/bot/cogs/modules/xpProtection');
const { LOOFARY_USER_ID } = require(root + 'src/config');
const levels = require(root + 'src/bot/commands/levels');

(async () => {
  // ---- module: toggle + list
  assert.equal(await xp.isXpProtected('p1'), false, 'not protected by default');
  await xp.setXpProtection('p1', true, LOOFARY_USER_ID);
  assert.equal(await xp.isXpProtected('p1'), true, 'protection turns on');
  await xp.setXpProtection('p1', true, LOOFARY_USER_ID); // idempotent upsert
  assert.deepEqual(await xp.listXpProtected(), ['p1'], 'listed once, not duplicated');
  await xp.setXpProtection('p1', false);
  assert.equal(await xp.isXpProtected('p1'), false, 'protection turns off');
  await xp.setXpProtection('p1', true, LOOFARY_USER_ID); // back on for the command tests
  console.log('✓ module: toggle on/off, idempotent, list');

  // ---- curse: a real line, placeholders filled
  const c = xp.curse('<@p1>', '<@admin>');
  assert.ok(c && !/\{(user|admin)\}/.test(c) && /<@p1>/.test(c), 'curse names the user, no leftover placeholders');
  assert.ok(xp.CURSES.every((l) => l.includes('{user}')), 'every curse references {user}');
  console.log('✓ curse: funny public line with the protected user woven in');

  // ---- slash enforcement
  const prot = { id: 'p1', bot: false, tag: 'Prot#1', toString: () => '<@p1>' };
  let last;
  const mk = (sub, target, actorId, amount = 100) => ({
    options: { getSubcommandGroup: () => null, getSubcommand: () => sub, getUser: () => target, getInteger: () => amount, getBoolean: () => null, getString: () => null },
    memberPermissions: { has: () => true }, // an admin
    user: { id: actorId },
    guild: { id: 'g1' }, guildId: 'g1',
    reply: async (o) => { last = o; return o; }
  });

  // admin tries to TAKE protected XP → public curse, no XP record touched
  await levels.execute(mk('takexp', prot, 'adminX'));
  assert.ok(/<@p1>/.test(last.content) && !last.ephemeral, 'takexp by admin → public curse');
  assert.equal(await UserLevel.findOne({ guildId: 'g1', userId: 'p1' }).lean(), null, 'no XP was removed');

  // admin tries to RESET protected XP → public curse
  await UserLevel.create({ guildId: 'g1', userId: 'p1', xp: 500, level: 3 });
  await levels.execute(mk('resetxp', prot, 'adminX'));
  assert.ok(/<@p1>/.test(last.content) && !last.ephemeral && !/Reset/.test(last.content), 'resetxp by admin → public curse');
  assert.equal((await UserLevel.findOne({ guildId: 'g1', userId: 'p1' }).lean()).xp, 500, 'XP untouched by the blocked reset');
  console.log('✓ slash: admins get cursed, protected XP is never taken or reset');

  // the OWNER can still reset it
  await levels.execute(mk('resetxp', prot, LOOFARY_USER_ID));
  assert.ok(/Reset/.test(last.content), 'owner can still reset');
  assert.equal((await UserLevel.findOne({ guildId: 'g1', userId: 'p1' }).lean()).xp, 0, 'owner reset went through');

  // an UNPROTECTED member is unaffected — admins can reset them as normal
  await UserLevel.create({ guildId: 'g1', userId: 'u2', xp: 200, level: 2 });
  const plain = { id: 'u2', bot: false, tag: 'Plain#2', toString: () => '<@u2>' };
  await levels.execute(mk('resetxp', plain, 'adminX'));
  assert.ok(/Reset/.test(last.content), 'unprotected member can still be reset by an admin');
  assert.equal((await UserLevel.findOne({ guildId: 'g1', userId: 'u2' }).lean()).xp, 0, 'unprotected reset went through');
  console.log('✓ slash: owner bypasses, and unprotected members are unaffected');

  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
