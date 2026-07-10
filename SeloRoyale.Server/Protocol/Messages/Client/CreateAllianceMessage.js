const PiranhaMessage = require('../../PiranhaMessage')
const AllianceCreateFailedMessage = require('../Server/AllianceCreateFailedMessage')
const AvailableServerCommandMessage = require('../Server/AvailableServerCommandMessage')
const AllianceStreamMessage = require('../Server/AllianceStreamMessage')
const AllianceDataMessage = require('../Server/AllianceDataMessage')
const OutOfSyncMessage = require('../Server/OutOfSyncMessage')

class CreateAllianceMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 11033
    this.version = 1
  }

  async decode () {
    this.data = {}
    this.data.Name = this.readString()
    this.data.Description = this.readString()
    this.readVInt()
    this.data.Badge = this.readVInt()
    this.data.Type = this.readVInt()
    this.data.RequiredTrophies = this.readVInt()
    this.data.Location = this.readVInt()
    this.data.Location = this.readVInt()
  }

  async process () {
    const player = this.client.player
    const db = this.client.mongoose

    if (player.inClan) {
      await new OutOfSyncMessage(this.client).send()
      return
    }

    if (!this.data.Name || this.data.Name.trim().length === 0) {
      await new OutOfSyncMessage(this.client).send()
      return
    }

    try {
      await db.createClan(player, {
        name: this.data.Name.trim(),
        description: this.data.Description || '',
        badge: this.data.Badge,
        type: this.data.Type,
        requiredTrophies: this.data.RequiredTrophies,
        location: this.data.Location
      })

      await new AvailableServerCommandMessage(this.client, 263, this.data).send()
      await new AvailableServerCommandMessage(this.client, 206, this.data).send()
      await new AllianceDataMessage(this.client, player.clan.ClanHighID, player.clan.ClanLowID).send()
      await new AllianceStreamMessage(this.client).send()
    } catch (e) {
      console.error(e)
      await new AllianceCreateFailedMessage(this.client).send()
    }
  }
}

module.exports = CreateAllianceMessage
