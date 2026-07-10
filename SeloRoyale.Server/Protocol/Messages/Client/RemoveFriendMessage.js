const PiranhaMessage = require('../../PiranhaMessage')

class RemoveFriendMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 18476
    this.version = 1
  }

  async decode () {
    this.data = { HighID: 0, LowID: 0 }
    try {
      this.data.HighID = this.readInt()
      this.data.LowID = this.readInt()
    } catch (e) {}
  }

  async process () {
    if (!this.client.player) return
    if (this.data.LowID == null) return

    const playerModel = this.client.mongoose?.mongoosePlayers
    const friends = Array.isArray(this.client.player.friends) ? this.client.player.friends : []
    this.client.player.friends = friends.filter(f => !(f.highID === this.data.HighID && f.lowID === this.data.LowID))
    this.client.player.markModified('friends')
    await this.client.player.save()

    if (playerModel) {
      const target = await playerModel.findOne({ highID: this.data.HighID, lowID: this.data.LowID })
      if (target && Array.isArray(target.friends)) {
        target.friends = target.friends.filter(f => !(f.highID === this.client.player.highID && f.lowID === this.client.player.lowID))
        target.markModified('friends')
        await target.save()
      }
    }
  }
}

module.exports = RemoveFriendMessage
