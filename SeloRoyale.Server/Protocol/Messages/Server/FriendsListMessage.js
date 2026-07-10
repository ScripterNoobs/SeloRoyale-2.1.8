const PiranhaMessage = require('../../PiranhaMessage')

class FriendsListMessage extends PiranhaMessage {
  constructor (client) {
    super()
    this.id = 29494
    this.client = client
    this.version = 1
    this.friends = []
  }

  async encode () {
    const playerModel = this.client.mongoose?.mongoosePlayers
    const friendRefs = Array.isArray(this.client.player?.friends) ? this.client.player.friends : []
    const friends = []

    if (playerModel && friendRefs.length) {
      for (const ref of friendRefs) {
        const friend = await playerModel.findOne({ highID: ref.highID, lowID: ref.lowID }).lean()
        if (friend) friends.push(friend)
      }
    }

    this.writeInt(0)
    this.writeInt(friends.length)

    for (const friend of friends) {
      this.writeLong(friend.highID, friend.lowID)
      this.writeBoolean(true)
      this.writeLong(friend.highID, friend.lowID)
      this.writeString(friend.name || 'Unnamed')
      this.writeVInt(0)
      this.writeVInt(friend.trophies || 0)
      this.writeBoolean(!!friend.inClan)
      if (friend.inClan) {
        this.writeLong(friend.clan?.ClanHighID || 0, friend.clan?.ClanLowID || 1)
        this.writeString('')
        this.writeVInt(57)
        this.writeVInt(1)
      }
      this.writeVInt(54)
      this.writeVInt(friend.arena || 1)
      this.writeString(null)
      this.writeString(null)
      this.writeVInt(-1)
      this.writeVInt(0)
      this.writeVInt(0)
    }
  }
}

module.exports = FriendsListMessage
