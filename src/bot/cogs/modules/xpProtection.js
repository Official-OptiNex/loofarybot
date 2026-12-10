// XP protection: the bot owner (loofary) can lock a member's XP so server admins can't take or reset it.
// Global (follows the person into every server). Voluntary XP loss (gambling, the pot, etc.) is NOT
// affected — this only blocks admin take/reset. When a non-owner tries anyway, they get a public "curse".
const XpProtection = require('../../../database/models/XpProtection');

/** Is this member's XP locked by the owner? Throws on DB error (caller must fail closed — never remove). */
async function isXpProtected(userId) {
  return !!(await XpProtection.exists({ userId: String(userId) }));
}

/** Turn protection on or off for a member (owner only). Returns the new state. */
async function setXpProtection(userId, on, byId = null) {
  if (on) {
    await XpProtection.updateOne(
      { userId: String(userId) },
      { $set: { protectedBy: byId || null }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
  } else {
    await XpProtection.deleteOne({ userId: String(userId) });
  }
  return !!on;
}

/** Every protected user id. */
async function listXpProtected() {
  return (await XpProtection.find({}, { userId: 1 }).lean()).map((r) => r.userId);
}

// Public, funny "you can't touch their XP" messages. {user} = the protected member, {admin} = whoever tried.
const CURSES = [
  '✨🔒 nice try — **{user}** has been **cursed with forever-growing XP** 📈 it can only go UP now. forever. 💀',
  '🛡️ the ancient XP wards flare to life — **{user}**’s XP is untouchable, and {admin} recoils in defeat 🫠',
  '🪄 *poof* your command bounced clean off **{user}**’s **XP force-field** 🧲 skill issue, honestly 💅',
  '📜 by loofary decree: **{user}**’s XP shall not be taken, reset, nor stolen. begone 👋',
  '🚫 **{user}** is protected by forces beyond mere admin perms 😤 their XP grows **eternal** 🌱📈',
  '🔮 the orb has spoken: **{user}**’s XP is **PERMANENT** ♾️ {admin} has been denied, peasant 🫡',
  '⚡ ZAP ⚡ the XP gods smite your little attempt 🌩️ **{user}** keeps every last point 💎',
  '🧿 **{user}** wields the **Amulet of Unresettable XP** 🪬 {admin}’s meddling fizzles into dust',
  '🐉 a dragon coils around **{user}**’s XP hoard 🏰 you are NOT getting past it today, champ',
  '💅 you really thought you could reset **{user}**? that’s adorable. the answer is no. forever no. ✋',
  '🙅 ERR_XP_PROTECTED: **{user}** cannot be nerfed 🧱 please stop touching the exhibit 🖼️',
  '👑 **{user}** has diplomatic immunity from XP removal 🛂 case closed, {admin}. good day.'
];

/** A random public curse. `user`/`admin` should already be mentions or names. */
function curse(user, admin = 'that admin') {
  return CURSES[Math.floor(Math.random() * CURSES.length)].replace(/\{user\}/g, user).replace(/\{admin\}/g, admin);
}

module.exports = { isXpProtected, setXpProtection, listXpProtected, curse, CURSES };
