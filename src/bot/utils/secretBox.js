// Encrypt small secrets (e.g. a saved PlayFab password) at rest with a key derived from the bot TOKEN,
// so nothing new has to be configured on the host. AES-256-GCM. If the TOKEN rotates, old blobs stop
// decrypting (open() returns null) and the secret must be re-entered — an acceptable, rare cost.
const crypto = require('crypto');
const { BOT_TOKEN } = require('../../config');

const KEY = crypto.scryptSync(String(BOT_TOKEN || 'loofary-dev'), 'loofary::secretbox::v1', 32);

/** Encrypt a string → a storable blob { v, iv, tag, data } (all base64/number). */
function seal(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const data = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return { v: 1, iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') };
}

/** Decrypt a blob from seal() → the original string, or null if it can't be read (tampered / key changed). */
function open(blob) {
  if (!blob || typeof blob !== 'object' || !blob.iv || !blob.tag || !blob.data) return null;
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', KEY, Buffer.from(blob.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(blob.tag, 'base64'));
    return Buffer.concat([decipher.update(Buffer.from(blob.data, 'base64')), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

const isSealed = (blob) => !!(blob && typeof blob === 'object' && blob.iv && blob.tag && blob.data);

module.exports = { seal, open, isSealed };
