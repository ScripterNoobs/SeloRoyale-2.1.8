const PiranhaMessage = require('../../PiranhaMessage')
const SectorStateMessage = require('../Server/SectorStateMessage')
const LogicBattle = require('../../../Core/LogicBattle')

class RequestSectorStateMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 11747
    this.version = 1
  }

  async decode () {}

  async process () {
    if (!this.client || !this.client.player) return

    const activeBattle = this.client.player.battleID
      ? LogicBattle.getBattleById(this.client.player.battleID)
      : null

    if (!activeBattle) return

    const opponent = activeBattle.getOpponent(this.client)
    await new SectorStateMessage(this.client, 1, opponent ? opponent.player : this.client.player).send()
  }
}

module.exports = RequestSectorStateMessage
