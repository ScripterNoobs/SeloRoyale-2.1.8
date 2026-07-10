const PiranhaMessage = require('../../PiranhaMessage')
const cards = require('../../../Utils/json/battlecards')
const OutOfSyncMessage = require('../../Messages/Server/OutOfSyncMessage')
const LogicBattle = require('../../../Core/LogicBattle')

class SectorCommandMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 10541
    this.version = 1
  }

  async decode () {
    this.data = {
      tick: 0,
      commandCount: 0,
      commands: []
    }

    if (!this.client || !this.client.player) return

    this.readVInt()
    this.data.tick = this.readVInt()
    if (this.data.tick <= 0) {
      this.client.end()
      return
    }

    this.data.commandCount = this.readByte()
    this.data.commands = []

    for (let i = 0; i < this.data.commandCount; i++) {
      try {
        const command = {}
        command.type = this.readByte()
        if (command.type === undefined) {
          await new OutOfSyncMessage(this.client).send()
          return
        }
        command.tick = this.readVInt()
        command.checksum = this.readByte()
        command.userId = {}
        command.userId.high = this.readVInt()
        command.userId.low = this.readVInt()
        command.deckIndex = this.readByte()
        command.card = {}
        command.card.high = this.readByte()
        command.card.low = this.readVInt()
        const cardEntry = cards.scid?.[command.card.high * 1000000 + command.card.low] ?? {}
        command.card.id = cardEntry.id
        command.spellIndex = this.readByte()
        command.card.level = this.readByte()
        command.coords = {}
        command.coords.x = this.readVInt()
        command.coords.y = this.readVInt()
        command.deb = cardEntry.name
        this.data.commands.push(command)
      } catch (e) {
        console.log(e)
        break
      }
    }
  }

  async process () {
    if (!this.client || !this.client.player) return

    const activeBattle = this.client.player.battleID
      ? LogicBattle.getBattleById(this.client.player.battleID)
      : (this.client.battle || null)

    if (!activeBattle) return

    activeBattle.battleLastCommandTime = Date.now()

    for (const command of this.data.commands || []) {
      activeBattle.commands.push(command)
    }
  }
}

module.exports = SectorCommandMessage
