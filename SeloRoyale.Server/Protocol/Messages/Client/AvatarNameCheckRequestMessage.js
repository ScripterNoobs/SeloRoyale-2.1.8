const PiranhaMessage = require('../../PiranhaMessage')
const AvailableServerCommandMessage = require('../Server/AvailableServerCommandMessage')
const AvatarNameChangeFailedMessage = require('../Server/AvatarNameChangeFailedMessage')

class AvatarNameCheckRequestMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 14315
    this.version = 1
  }

  async decode () {
    this.data = {}

    this.data.Name = this.readString()
    this.data.ChangeState = this.readVInt()
  }

  async process () {
    if (!this.client.player) return

    const name = String(this.data.Name || '').trim()

    if (this.client.player.nameChangesCount > 1) {
      await new AvatarNameChangeFailedMessage(this.client).send()
      return
    }

    if (name.length < 2 || name.length > 15) {
      await new AvatarNameChangeFailedMessage(this.client).send()
      return
    }

    this.client.player.name = name
    this.client.player.nameChangesCount += 1
    this.client.player.markModified('name')
    this.client.player.markModified('nameChangesCount')
    await this.client.player.save()

    await new AvailableServerCommandMessage(this.client, 278).send()
  }
}

module.exports = AvatarNameCheckRequestMessage
