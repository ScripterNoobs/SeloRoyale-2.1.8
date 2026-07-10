const PiranhaMessage = require('../../PiranhaMessage')
const { randomBytes } = require('crypto')

class ServerHelloMessage extends PiranhaMessage {
  constructor (client) {
    super()
    this.id = 20100
    this.client = client
    this.version = 0
  }

  async encode () {
    const token = randomBytes(24)
    this.writeInt(24)
    this.writeBytesWithoutLength(token)
  }
}

module.exports = ServerHelloMessage
