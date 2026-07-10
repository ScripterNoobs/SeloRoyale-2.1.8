const crypto = require('crypto')

function hashPassword (password, salt) {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(String(password), usedSalt, 64).toString('hex')
  return { hash, salt: usedSalt }
}

function verifyPassword (password, hash, salt) {
  if (!hash) return false
  if (!salt) {
    return String(hash) === String(password)
  }
  const result = hashPassword(password, salt)
  try {
    return crypto.timingSafeEqual(Buffer.from(result.hash, 'hex'), Buffer.from(hash, 'hex'))
  } catch (e) {
    return false
  }
}

module.exports = { hashPassword, verifyPassword }
