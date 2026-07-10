const config = require('../../config.json')
const Nacl = require('./Nacl')
const Nonce = require('./Nonce')
const { randomBytes } = require('crypto')

function toBuffer (value) {
  if (value == null) return null
  if (Buffer.isBuffer(value)) return value
  return Buffer.from(value)
}

/**
 * PepperEncrypter — NaCl box encryption (Supercell Pepper).
 * Replaces weak static RC4 with per-session authenticated encryption.
 */
class PepperEncrypter {
  constructor () {
    const pepper = config.Server.Crypto.Pepper || {}
    if (!pepper.ClientSecretKey || !pepper.ServerPublicKey) {
      throw new Error('[PEPPER] Missing ClientSecretKey / ServerPublicKey in config.json')
    }

    this.client_secret_key = new Uint8Array(Buffer.from(pepper.ClientSecretKey, 'hex'))
    this.client_public_key = new Uint8Array(32)
    Nacl.lowlevel.crypto_scalarmult_base(this.client_public_key, this.client_secret_key)
    this.server_public_key = new Uint8Array(Buffer.from(pepper.ServerPublicKey, 'hex'))
    this.client_nonce = new Nonce()
    this.server_nonce = null
    this.session_token = null
    this.key = null
    this.handshakeDone = false
  }

  decrypt (type, bytes) {
    bytes = toBuffer(bytes)
    if (!bytes) return Buffer.alloc(0)

    // ClientHello is plaintext
    if (type === 10100) {
      return bytes
    }

    // LoginMessage — establish session from ClientHello token
    if (type === 10101) {
      if (bytes.length < 32) {
        throw new Error('[PEPPER] Login payload too short')
      }

      const clientPublic = bytes.slice(0, 32)
      // Some clients send their pk; keep derived pk from secret for this private-server model
      void clientPublic

      const sealed = bytes.slice(32)
      this.key = Nacl.box.before(this.server_public_key, this.client_secret_key)

      const nonce = new Nonce({
        Keys: [this.client_public_key, this.server_public_key]
      })

      const decrypted = toBuffer(Nacl.box.open.after(sealed, nonce.bytes(), this.key))
      if (!decrypted || decrypted.length < 48) {
        throw new Error('[PEPPER] Failed to decrypt LoginMessage')
      }

      const sessionToken = decrypted.slice(0, 24)
      if (!this.session_token || this.session_token.length < 24) {
        throw new Error('[PEPPER] Missing session token — ClientHello/ServerHello required first')
      }

      if (!sessionToken.equals(Buffer.from(this.session_token))) {
        throw new Error('[PEPPER] Invalid session token')
      }

      this.client_nonce = new Nonce({
        nonce: new Uint8Array(decrypted.slice(24, 48))
      })

      return decrypted.slice(48)
    }

    // Post-login client packets
    if (!this.key) {
      throw new Error('[PEPPER] Decrypt called before session key was established')
    }

    this.client_nonce.increment()
    const opened = toBuffer(Nacl.box.open.after(bytes, this.client_nonce.bytes(), this.key))
    if (!opened) {
      throw new Error(`[PEPPER] Failed to decrypt message ${type}`)
    }
    return opened
  }

  encrypt (type, bytes) {
    bytes = toBuffer(bytes) || Buffer.alloc(0)

    // ServerHello — plaintext, stores random session token
    if (type === 20100) {
      // payload: int32 length (24) + 24-byte token
      if (bytes.length >= 28) {
        this.session_token = Buffer.from(bytes.slice(4, 28))
      }
      return bytes
    }

    // LoginFailed (20103) / legacy LoginOk (20104) / this server's LoginOk (22280)
    // perform Pepper key ratchet
    const handshakeIds = [20103, 20104, 22280]
    if (handshakeIds.includes(type) && this.session_token && !this.handshakeDone) {
      if (!this.key) {
        this.key = Nacl.box.before(this.server_public_key, this.client_secret_key)
      }

      const nonce = new Nonce({
        nonce: this.client_nonce.bytes(),
        Keys: [this.client_public_key, this.server_public_key]
      })

      this.server_nonce = new Nonce()
      const nextKey = new Uint8Array(randomBytes(32))
      const buffer = new Uint8Array(56 + bytes.length)
      buffer.set(this.server_nonce.bytes())
      buffer.set(nextKey, 24)
      buffer.set(bytes, 56)

      const encrypted = toBuffer(Nacl.box.after(buffer, nonce.bytes(), this.key))
      this.key = nextKey
      this.handshakeDone = true
      return encrypted
    }

    if (!this.key || !this.server_nonce) {
      throw new Error(`[PEPPER] Encrypt called for ${type} before handshake (LoginOk/LoginFailed)`)
    }

    this.server_nonce.increment()
    return toBuffer(Nacl.box.after(bytes, this.server_nonce.bytes(), this.key))
  }
}

module.exports = PepperEncrypter
