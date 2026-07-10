const PiranhaMessage = require('../../PiranhaMessage')
const crypto = require('crypto')

class GetTokenFriendResultMessage extends PiranhaMessage {
  constructor (client) {
    super()
    this.id = 22089
    this.client = client
    this.version = 1
  }

  async encode () {
    this.writeBoolean(true)

    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    const buffer = crypto.randomBytes(8)
    let token = ''
    for (let i = 0; i < buffer.length; i++) {
      token += chars[buffer[i] % chars.length]
    }

    this.client.player.friendToken = token
    this.writeString(token)
    this.client.player.markModified('friendToken')
    await this.client.player.save()
  }
}

module.exports = GetTokenFriendResultMessage
