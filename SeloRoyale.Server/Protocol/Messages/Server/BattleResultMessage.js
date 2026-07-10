const PiranhaMessage = require('../../PiranhaMessage')

class BattleResultMessage extends PiranhaMessage {
  constructor (client, resultData = {}) {
    super()
    this.id = 28934
    this.client = client
    this.version = 1
    this.resultData = resultData || {}
  }

  async encode () {
    const result = this.resultData.result != null ? this.resultData.result : 1
    const ownTrophies = this.resultData.ownTrophies != null ? this.resultData.ownTrophies : 0
    const opponentTrophies = this.resultData.opponentTrophies != null ? this.resultData.opponentTrophies : 0
    const ownCrowns = this.resultData.ownCrowns != null ? this.resultData.ownCrowns : 0
    const opponentCrowns = this.resultData.opponentCrowns != null ? this.resultData.opponentCrowns : 0

    this.writeVInt(result)
    this.writeVInt(ownTrophies)

    this.writeVInt(0)
    this.writeVInt(opponentTrophies)

    this.writeVInt(0)
    this.writeVInt(63)

    this.writeVInt(0)
    this.writeVInt(0)

    this.writeVInt(ownCrowns)
    this.writeVInt(opponentCrowns)

    this.writeVInt(19)
    this.writeVInt(225)
    this.writeVInt(0)
    this.writeVInt(0)
    this.writeVInt(4)
    this.writeVInt(47)
    this.writeVInt(1260)
    this.writeVInt(1293)
    this.writeVInt(11)
    this.writeVInt(1260)

    this.writeVInt(58)
    this.writeVInt(205)

    this.writeVInt(21)
    this.writeVInt(1)
  }
}

module.exports = BattleResultMessage
