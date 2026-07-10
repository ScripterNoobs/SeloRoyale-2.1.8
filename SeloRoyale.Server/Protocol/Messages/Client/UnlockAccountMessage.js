const PiranhaMessage = require('../../PiranhaMessage')
const UnlockAccountOkMessage = require('../Server/UnlockAccountOkMessage')
const UnlockAccountFailedMessage = require('../Server/UnlockAccountFailedMessage')

class UnlockAccountMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 18902
    this.version = 1
  }

  async decode () {
    this.data = {}

    this.data.HighID = this.readInt()
    this.data.LowID = this.readInt()
    this.data.Token = this.readString()
    this.data.UnlockCode = this.readString()
  }

  async process () {
    const playerModel = this.client.mongoose?.mongoosePlayers
    if (!playerModel) {
      await new UnlockAccountFailedMessage(this.client, 4).send()
      return
    }

    const player = await playerModel.findOne({
      highID: this.data.HighID,
      lowID: this.data.LowID,
      token: this.data.Token
    })

    if (!player) {
      await new UnlockAccountFailedMessage(this.client, 4).send()
      return
    }

    if (!player.unlockCode || String(player.unlockCode) !== String(this.data.UnlockCode || '')) {
      await new UnlockAccountFailedMessage(this.client, 4).send()
      return
    }

    player.accountLocked = 0
    player.unlockCode = ''
    player.markModified('accountLocked')
    player.markModified('unlockCode')
    await player.save()

    await new UnlockAccountOkMessage(this.client).send()
  }
}

module.exports = UnlockAccountMessage
