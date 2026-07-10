const OutOfSyncMessage = require('../../Messages/Server/OutOfSyncMessage')
const KickAllianceMemberOkMessage = require('../../Messages/Server/KickAllianceMemberOkMessage')
const AllianceStreamEntryMessage = require('../../Messages/Server/AllianceStreamEntryMessage')
const AllianceStreamMessage = require('../../Messages/Server/AllianceStreamMessage')
const ConnectedClients = require('../../../Core/ConnectedClients')

class LogicKickAllianceMemberCommand {
  constructor () {}

  async decode (self) {
    this.data = {}

    self.readVInt()
    self.readVInt()
    this.data.Message = self.readString()
    this.data.MemberHighID = self.readVInt()
    this.data.MemberLowID = self.readVInt()

    //console.log(this.data)
  }

  async process (self) {
    const db = self.client.mongoose

    if (!self.client.player?.inClan) {
      await new OutOfSyncMessage(self.client).send()
      return
    }

    const clan = await db.getClanByID(self.client.player.clan?.ClanHighID, self.client.player.clan?.ClanLowID)
    if (!clan) {
      await new OutOfSyncMessage(self.client).send()
      return
    }

    const requesterEntry = (clan.members || []).find(member => member.highID === self.client.player.highID && member.lowID === self.client.player.lowID)
    const targetEntry = (clan.members || []).find(member => member.highID === this.data.MemberHighID && member.lowID === this.data.MemberLowID)

    if (!requesterEntry || !targetEntry) {
      await new OutOfSyncMessage(self.client).send()
      return
    }

    const requesterRole = requesterEntry.role
    const targetRole = targetEntry.role
    const roleRank = { 2: 4, 4: 3, 3: 2, 1: 1 }

    if (requesterRole !== 2 && requesterRole !== 3 && requesterRole !== 4) {
      await new OutOfSyncMessage(self.client).send()
      return
    }

    if (requesterEntry.highID === targetEntry.highID && requesterEntry.lowID === targetEntry.lowID) {
      await new OutOfSyncMessage(self.client).send()
      return
    }

    if ((roleRank[requesterRole] || 0) <= (roleRank[targetRole] || 0)) {
      await new OutOfSyncMessage(self.client).send()
      return
    }

    clan.members = (clan.members || []).filter(member => !(member.highID === this.data.MemberHighID && member.lowID === this.data.MemberLowID))

    if (clan.members.length === 0) {
      await db.mongooseClans.deleteOne({ highID: clan.highID, lowID: clan.lowID })
    } else {
      clan.trophies = clan.members.reduce((sum, member) => sum + (member.trophies || 0), 0)
      clan.markModified('members')
      await clan.save()
    }

    const targetPlayer = await db.mongoosePlayers.findOne({ highID: this.data.MemberHighID, lowID: this.data.MemberLowID })
    const targetClient = Array.from(ConnectedClients).find(client =>
      client?.player &&
      client.player.highID === this.data.MemberHighID &&
      client.player.lowID === this.data.MemberLowID
    )

    if (targetClient && targetClient.player) {
      const AvailableServerCommandMessage = require('../../Messages/Server/AvailableServerCommandMessage')
      await new AvailableServerCommandMessage(targetClient, 290).send()
    }

    if (targetPlayer) {
      targetPlayer.inClan = 0
      targetPlayer.clan = { ClanHighID: 0, ClanLowID: 1, ClanRole: 0 }
      targetPlayer.markModified('clan')
      await targetPlayer.save()
    }

    if (targetClient && targetClient.player) {
      targetClient.player.inClan = 0
      targetClient.player.clan = { ClanHighID: 0, ClanLowID: 1, ClanRole: 0 }
    }

    const eventEntry = {
      id: Date.now(),
      StreamEntryType: 4,
      senderHighID: self.client.player.highID,
      senderLowID: self.client.player.lowID,
      senderName: self.client.player.name || '',
      senderRole: requesterEntry.role,
      timestamp: Date.now(),
      eventType: 1,
      targetHighID: this.data.MemberHighID,
      targetLowID: this.data.MemberLowID,
      targetName: targetEntry.name || `${this.data.MemberHighID}:${this.data.MemberLowID}`
    }

    if (clan.members.length > 0 && Array.isArray(clan.messages)) {
      clan.messages = clan.messages.concat(eventEntry).slice(-100)
      clan.markModified('messages')
      await clan.save()
    }

    for (const client of ConnectedClients) {
      if (!client?.player) continue
      if (client.player.highID === this.data.MemberHighID && client.player.lowID === this.data.MemberLowID) continue
      if (!client.player.inClan) continue
      if (client.player.clan?.ClanHighID !== clan.highID || client.player.clan?.ClanLowID !== clan.lowID) continue

      if (client === self.client) {
        await new AllianceStreamMessage(client).send()
      } else {
        await new AllianceStreamEntryMessage(client, eventEntry).send()
      }
    }

    await new KickAllianceMemberOkMessage(self.client).send()
  }
}

module.exports = LogicKickAllianceMemberCommand