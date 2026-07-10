const PiranhaMessage = require('../../PiranhaMessage')
const FriendListUpdateMessage = require('../Server/FriendListUpdateMessage')
const ServerErrorMessage = require('../Server/ServerErrorMessage')

class AcceptTokenFriendMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 13922
    this.version = 1
  }

  async decode () {
    this.data = {}
    const raw = this.readString()
    const match = String(raw || '').match(/[A-Za-z0-9]{4,}/)
    this.data.Token = match ? match[0].slice(0, 17) : null
  }

  async process () {
    if (!this.client.player || !this.data.Token) {
      await new ServerErrorMessage(this.client, 'Invalid friend token.').send()
      return
    }

    const playerModel = this.client.mongoose?.mongoosePlayers
    if (!playerModel) return

    const target = await playerModel.findOne({ friendToken: this.data.Token })
    if (!target) {
      await new ServerErrorMessage(this.client, 'Friend token not found.').send()
      return
    }

    if (target.lowID === this.client.player.lowID) {
      await new ServerErrorMessage(this.client, 'You cannot add yourself.').send()
      return
    }

    const selfFriends = Array.isArray(this.client.player.friends) ? this.client.player.friends : []
    const targetFriends = Array.isArray(target.friends) ? target.friends : []

    const alreadyFriends = selfFriends.some(f => f.lowID === target.lowID && f.highID === target.highID)
    if (!alreadyFriends) {
      selfFriends.push({ highID: target.highID, lowID: target.lowID })
      targetFriends.push({ highID: this.client.player.highID, lowID: this.client.player.lowID })

      this.client.player.friends = selfFriends
      target.friends = targetFriends
      this.client.player.markModified('friends')
      target.markModified('friends')
      await this.client.player.save()
      await target.save()
    }

    await new FriendListUpdateMessage(this.client, target).send()
  }
}

module.exports = AcceptTokenFriendMessage
