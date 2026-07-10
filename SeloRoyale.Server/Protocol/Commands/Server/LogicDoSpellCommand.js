class LogicDoSpellCommand {
  constructor () {}

  async decode (self) {
    this.data = {}

    this.data.ClientTick = self.readVInt()
    this.data.Checksum = self.readVInt()
    this.data.SenderHighId = self.readVInt()
    this.data.SenderLowId = self.readVInt()
    this.data.SpellDeckIndex = self.readVInt()
    this.data.ClassId = self.readVInt()
    this.data.InstanceId = self.readVInt()
    this.data.SpellIndex = self.readVInt()
    this.data.TroopLevel = self.readVInt()
    this.data.X = self.readVInt()
    this.data.Y = self.readVInt()
  }

  getCommand (self) {
    const commands = self.client?.battle?.commands
    if (Array.isArray(commands) && commands.length) {
      return commands[commands.length - 1]
    }
    if (commands && typeof commands === 'object') {
      return commands
    }
    return this.data || {}
  }

  async encode (self) {
    const command = this.getCommand(self)

    self.writeVInt(command.type || 51)
    self.writeVInt(command.tick || command.ClientTick || 0)
    self.writeVInt(command.checksum || command.Checksum || 0)
    self.writeVInt((command.userId && command.userId.high) || command.SenderHighId || 0)
    self.writeVInt((command.userId && command.userId.low) || command.SenderLowId || 0)
    self.writeVInt(command.deckIndex != null ? command.deckIndex : (command.SpellDeckIndex || 0))
    self.writeVInt((command.card && command.card.high) || command.ClassId || 0)
    self.writeVInt((command.card && (command.card.id != null ? command.card.id : command.card.low)) || command.InstanceId || 0)
    self.writeVInt(command.spellIndex != null ? command.spellIndex : (command.SpellIndex || 0))
  }

  async process (self) {}
}

module.exports = LogicDoSpellCommand
