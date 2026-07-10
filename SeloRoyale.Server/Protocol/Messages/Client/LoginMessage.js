const PiranhaMessage = require('../../PiranhaMessage')
const LoginFailedMessage = require('../Server/LoginFailedMessage')
const LoginOkMessage = require('../Server/LoginOkMessage')
const OwnHomeDataMessage = require('../Server/OwnHomeDataMessage')
const InboxCountMessage = require('../Server/InboxCountMessage')
const AllianceStreamMessage = require('../Server/AllianceStreamMessage')
const AllianceOnlineStatusUpdatedMessage = require('../Server/AllianceOnlineStatusUpdatedMessage')

const config = require('../../../config.json')
const LogicBattle = require('../../../Core/LogicBattle')

class LoginMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 10101
    this.version = 1
  }

  async decode () {
    this.data = {}

    this.data.HighID = this.readInt()
    this.data.LowID = this.readInt()
    this.data.Token = this.readString()
    this.data.Major = this.readVInt()
    this.data.Build = this.readVInt()
    this.data.Content = this.readVInt()
    this.data.FingerprintSHA = this.readString()
  }

  async process () {
    if (config.Server.MaintenanceEnabled === true) {
      if (!config.Server.Admins.includes(this.data.LowID)) {
        await new LoginFailedMessage(this.client, 10, '', config.Server.MaintenanceSeconds).send()
        return
      }
    }

    if (config.Server.Banned.includes(this.data.LowID)) {
      await new LoginFailedMessage(this.client, 11).send()
      return
    }

    if (this.data.FingerprintSHA !== config.Server.Fingerprint) {
      if (config.Server.ContentPatchEnabled === true) {
        await new LoginFailedMessage(this.client, 7, config.Server.Fingerprint).send()
        return
      }
    }

    const isNewAccount = !this.data.Token || this.data.Token.length === 0 || this.data.LowID === 0

    this.client.userObject = {
      highID: this.data.HighID,
      lowID: this.data.LowID,
      token: this.data.Token
    }

    const playerModel = this.client.mongoose?.mongoosePlayers
    let player = null

    if (playerModel && !isNewAccount) {
      player = await playerModel.findOne({
        highID: this.data.HighID,
        lowID: this.data.LowID,
        token: this.data.Token
      })

      if (!player) {
        await new LoginFailedMessage(this.client, 3, 'Invalid account credentials.').send()
        return
      }
    }

    if (player?.switchAccountTarget) {
      const targetPlayer = await playerModel.findOne({ lowID: player.switchAccountTarget })
      if (targetPlayer && player.switchAccountToken) {
        this.data.HighID = targetPlayer.highID
        this.data.LowID = targetPlayer.lowID
        this.data.Token = targetPlayer.token

        this.client.userObject = {
          highID: this.data.HighID,
          lowID: this.data.LowID,
          token: this.data.Token
        }

        player.switchAccountTarget = 0
        player.switchAccountToken = ''
        player.markModified('switchAccountTarget')
        player.markModified('switchAccountToken')
        await player.save()

        player = targetPlayer
      }
    }

    if (!player) {
      try {
        player = await new Promise((resolve, reject) => {
          this.client.mongoose.getPlayer(this.client, (err, createdPlayer) => {
            if (err) reject(err)
            else resolve(createdPlayer)
          })
        })
      } catch (err) {
        console.log(err)
        await new LoginFailedMessage(this.client, 1, 'Failed to create account.').send()
        return
      }
    }

    await this.login(player)
  }

  async login (player) {
    this.client.player = player
    this.client.userObject = {
      highID: player.highID,
      lowID: player.lowID,
      token: player.token
    }

    if (this.client.player.accountLocked === 1) {
      await new LoginFailedMessage(this.client, 13).send()
      return
    }

    await new LoginOkMessage(this.client).send()
    await new OwnHomeDataMessage(this.client).send()
    await new InboxCountMessage(this.client).send()

    if (this.client.player.battleID != 0) {
      const activeBattle = LogicBattle.getBattleById(this.client.player.battleID)
      if (activeBattle) {
        await activeBattle.rejoinClient(this.client)
        return
      }
      this.client.player.battleID = 0
      this.client.player.markModified('battleID')
      await this.client.player.save()
    }

    if (this.client.player.inClan) {
      await new AllianceStreamMessage(this.client).send()
      await new AllianceOnlineStatusUpdatedMessage(this.client).send()
    }
  }
}

module.exports = LoginMessage
