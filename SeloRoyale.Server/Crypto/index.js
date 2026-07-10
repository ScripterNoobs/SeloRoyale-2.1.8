const RC4Encrypter = require('./RC4/RC4Encrypter')
const PepperEncrypter = require('./PepperCrypto/PepperEncrypter')
const CRYPTO_ENUM = require('./CryptoTypes')

/**
 * StreamEncrypter — facade for packet crypto.
 * Prefer Pepper (NaCl). RC4 remains only as legacy fallback.
 */
class StreamEncrypter {
  constructor (type) {
    this.crypto = null
    this.cryptoType = type

    switch (type) {
      case CRYPTO_ENUM.RC4:
        console.warn('[CRYPTO] >> RC4 is legacy/weak. Prefer Pepper (Type: 1).')
        this.crypto = new RC4Encrypter()
        break
      case CRYPTO_ENUM.PEPPER:
        this.crypto = new PepperEncrypter()
        console.log('[CRYPTO] >> Pepper (NaCl) encryption active')
        break
      default:
        console.warn('[CRYPTO] >> Undefined crypto type: ' + type + ' — falling back to Pepper')
        this.cryptoType = CRYPTO_ENUM.PEPPER
        this.crypto = new PepperEncrypter()
    }
  }

  encrypt (type, bytes) {
    switch (this.cryptoType) {
      case CRYPTO_ENUM.RC4:
        return this.crypto.encrypt(bytes)
      case CRYPTO_ENUM.PEPPER:
        return this.crypto.encrypt(type, bytes)
      default:
        return bytes
    }
  }

  decrypt (type, bytes) {
    switch (this.cryptoType) {
      case CRYPTO_ENUM.RC4:
        return this.crypto.decrypt(bytes)
      case CRYPTO_ENUM.PEPPER:
        return this.crypto.decrypt(type, bytes)
      default:
        return bytes
    }
  }
}

module.exports = StreamEncrypter
