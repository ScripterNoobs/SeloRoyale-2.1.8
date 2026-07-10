const PiranhaMessage = require('../../PiranhaMessage')
const AvailableServerCommandMessage = require('../Server/AvailableServerCommandMessage')
const AllianceJoinOkMessage = require('../Server/AllianceJoinOkMessage')
const AllianceJoinFailedMessage = require('../Server/AllianceJoinFailedMessage')
const AllianceStreamMessage = require('../Server/AllianceStreamMessage')
const AllianceDataMessage = require('../Server/AllianceDataMessage')

class JoinAllianceUsingInvitationMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 19597
    this.version = 1
  }

  async decode () {
    this.data = {}
    const [highID, lowID] = this.readLong()
    this.data.AllianceHighID = highID
    this.data.AllianceLowID = lowID
  }

  async process () {
    const player = this.client.player
    const db = this.client.mongoose

    if (player.inClan) {
      await new AllianceJoinFailedMessage(this.client).send()
      return
    }

    const clan = await db.getClanByID(this.data.AllianceHighID, this.data.AllianceLowID)
    if (!clan) {
      await new AllianceJoinFailedMessage(this.client).send()
      return
    }

    if (clan.type === 2) {
      await new AllianceJoinFailedMessage(this.client).send()
      return
    }

    const invitation = (clan.messages || []).find(entry =>
      (entry.StreamEntryType === 3 || entry.type === 'invitation' || entry.StreamEntryType === 'invitation') &&
      Number(entry.targetHighID) === Number(player.highID) &&
      Number(entry.targetLowID) === Number(player.lowID)
    )

    if (!invitation && clan.type === 1) {
      await new AllianceJoinFailedMessage(this.client).send()
      return
    }

    try {
      await db.joinClan(player, clan, true)

      if (invitation) {
        clan.messages = (clan.messages || []).filter(entry => entry !== invitation && entry.id !== invitation.id)
        clan.markModified('messages')
        await clan.save()
      }

      await new AvailableServerCommandMessage(this.client, 263, this.data).send()
      await new AllianceJoinOkMessage(this.client).send()
      await new AllianceDataMessage(this.client, player.clan.ClanHighID, player.clan.ClanLowID).send()
      await new AllianceStreamMessage(this.client).send()
    } catch (e) {
      console.error(e)
      await new AllianceJoinFailedMessage(this.client).send()
    }
  }
}

module.exports = JoinAllianceUsingInvitationMessage
