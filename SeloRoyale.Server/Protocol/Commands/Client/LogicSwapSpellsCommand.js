const cardUtils = require('../../../Utils/cardUtils')
const utils = require('../../../Utils')

class LogicSwapSpellsCommand {
  constructor () {}

  async decode (self) {
    this.data = {}

    this.data.StartTick = self.readVInt()
    this.data.EndTick = self.readVInt()
    this.data.AccountHighID = self.readVInt()
    this.data.AccountLowID = self.readVInt()
    this.data.CardIndex = self.readVInt()
    this.data.Slot = self.readVInt()
    this.data.Unknown = self.readVInt()
  }

  async process (self) {
    try {
      const player = self.client.player
      if (!player || !Array.isArray(player.cards)) return

      const selected = player.selectedDeck || 0
      if (!Array.isArray(player.decks)) player.decks = []
      if (!Array.isArray(player.decks[selected])) {
        player.decks[selected] = [26000000, 26000001, 26000002, 26000003, 26000004, 26000005, 26000006, 26000007]
      }

      const deck = player.decks[selected]
      if (this.data.Slot < 0 || this.data.Slot >= deck.length) return

      const cardsOutOfDeck = []
      for (const card of player.cards) {
        const scid = cardUtils.instanceIDtoSCID(card.ID)
        if (scid != null && !deck.includes(scid)) {
          cardsOutOfDeck.push(card)
        }
      }
      self.client.cardsOutOfDeck = cardsOutOfDeck

      if (this.data.CardIndex < 0 || this.data.CardIndex >= cardsOutOfDeck.length) return

      const oldDeckCardSCID = deck[this.data.Slot]
      const oldDeckCard = utils.findObjectByKey(player.cards, 'ID', cardUtils.SCIDtoInstanceID(oldDeckCardSCID))
      const newDeckCard = cardsOutOfDeck[this.data.CardIndex]
      const newDeckCardSCID = cardUtils.instanceIDtoSCID(newDeckCard.ID)
      if (newDeckCardSCID == null) return

      deck[this.data.Slot] = newDeckCardSCID
      player.decks[selected] = deck
      self.client.cardsOutOfDeck[this.data.CardIndex] = oldDeckCard || { ID: cardUtils.SCIDtoInstanceID(oldDeckCardSCID), level: 0, xpPoints: 1 }

      player.markModified('decks')
      await player.save()
    } catch (e) {
      console.log(e)
    }
  }
}

module.exports = LogicSwapSpellsCommand
