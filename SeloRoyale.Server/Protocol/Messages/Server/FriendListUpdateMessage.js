const PiranhaMessage = require('../../PiranhaMessage')

class FriendListUpdateMessage extends PiranhaMessage {
  constructor (client, friendPlayer = null) {
    super()
    this.id = 24876
    this.client = client
    this.friendPlayer = friendPlayer
    this.version = 1
  }

  async encode () {
    const friend = this.friendPlayer
    this.writeLong(friend ? friend.highID : 0, friend ? friend.lowID : 1)
    this.writeBoolean(true)
    this.writeLong(friend ? friend.highID : 0, friend ? friend.lowID : 1)
    this.writeString(friend ? (friend.name || 'Unnamed') : 'Unnamed')
    this.writeString('')
    this.writeString('')
    this.writeVInt(friend ? (friend.level || 1) : 1)
    this.writeVInt(friend ? (friend.trophies || 0) : 0)
    this.writeBoolean(!!(friend && friend.inClan))
    if (friend && friend.inClan) {
      this.writeLong(friend.clan.ClanHighID || 0, friend.clan.ClanLowID || 1)
      this.writeString('')
      this.writeVInt(57)
      this.writeVInt(1)
    }
    this.writeVInt(friend ? (friend.arena || 1) : 1)
    this.writeString('')
    this.writeString('')
    this.writeVInt(0)
    this.writeInt(0)
    this.writeInt(0)
  }
}

module.exports = FriendListUpdateMessage
