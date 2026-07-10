const PiranhaMessage = require('../../PiranhaMessage')

class KeepAliveMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 19911
    this.version = 1
  }

  async decode () {}

  async process () {}
}

module.exports = KeepAliveMessage
