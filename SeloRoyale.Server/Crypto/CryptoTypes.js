const CRYPTO_TYPES = {
  RC4: 0, // legacy — weak, static keystream
  PEPPER: 1 // NaCl box — recommended
}

module.exports = CRYPTO_TYPES
