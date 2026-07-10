const PiranhaMessage = require('../../PiranhaMessage')
const config = require('../../../config.json')

class UdpConnectionInfoMessage extends PiranhaMessage {
  constructor (client) {
    super()
    this.id = 25513
    this.client = client
    this.version = 1
  }

  async encode () {
    this.writeVInt(config.Server.BattlePort)
    this.writeString(config.Server.BattleHost)
    this.writeLogicLong(0, this.client.player?.battleID || this.client.battle?.id || 1)
    this.writeStringReference('nonce')
  }
}

module.exports = UdpConnectionInfoMessage
