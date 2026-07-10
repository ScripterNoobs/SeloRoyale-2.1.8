const PiranhaMessage = require('../../PiranhaMessage')
const AllianceInvitationSentOkMessage = require('../Server/AllianceInvitationSentOkMessage')
const AllianceInvitationSendFailedMessage = require('../Server/AllianceInvitationSendFailedMessage')

class SendAllianceInvitationMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 14813
    this.version = 1
  }

  async decode () {
    this.data = {}

    this.data.HighID = this.readInt()
    this.data.LowID = this.readInt()

    //console.log(this.data)
  }

  async process () {
    const player = this.client.player
    const db = this.client.mongoose

    if (!player?.inClan) {
      await new AllianceInvitationSendFailedMessage(this.client, 2).send()
      return
    }

    const role = player.clan?.ClanRole
    if (role !== 2 && role !== 3 && role !== 4) {
      await new AllianceInvitationSendFailedMessage(this.client, 2).send()
      return
    }

    const target = await db.getPlayerByID(this.data.HighID, this.data.LowID)
    if (!target) {
      await new AllianceInvitationSendFailedMessage(this.client, 6).send()
      return
    }

    if (target.inClan) {
      await new AllianceInvitationSendFailedMessage(this.client, 4).send()
      return
    }

    const clan = await db.getClanByID(player.clan.ClanHighID, player.clan.ClanLowID)
    if (!clan) {
      await new AllianceInvitationSendFailedMessage(this.client, 2).send()
      return
    }

    const invitation = {
      id: Date.now(),
      StreamEntryType: 3,
      type: 'invitation',
      senderHighID: player.highID,
      senderLowID: player.lowID,
      senderName: player.name || '',
      senderRole: role,
      targetHighID: this.data.HighID,
      targetLowID: this.data.LowID,
      timestamp: Date.now(),
      Message: '',
      clanHighID: clan.highID,
      clanLowID: clan.lowID
    }

    const alreadyInvited = (clan.messages || []).some(entry =>
      (entry.StreamEntryType === 3 || entry.type === 'invitation') &&
      Number(entry.targetHighID) === Number(this.data.HighID) &&
      Number(entry.targetLowID) === Number(this.data.LowID)
    )
    if (alreadyInvited) {
      await new AllianceInvitationSendFailedMessage(this.client, 5).send()
      return
    }

    if (Array.isArray(clan.messages)) {
      clan.messages = clan.messages.concat(invitation).slice(-100)
      clan.markModified('messages')
      await clan.save()
    }

    await new AllianceInvitationSentOkMessage(this.client).send()
  }
}

module.exports = SendAllianceInvitationMessage
