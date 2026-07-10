const SectorHeartbeatMessage = require('../Protocol/Messages/Server/SectorHeartbeatMessage')
const BattleResultMessage = require('../Protocol/Messages/Server/BattleResultMessage')
const BattleEventMessage = require('../Protocol/Messages/Server/BattleEventMessage')
const StopHomeLogicMessage = require('../Protocol/Messages/Server/StopHomeLogicMessage')
const UdpConnectionInfoMessage = require('../Protocol/Messages/Server/UdpConnectionInfoMessage')
const SectorStateMessage = require('../Protocol/Messages/Server/SectorStateMessage')

class LogicBattle {
  constructor () {
    this.id = LogicBattle.getNextBattleID()
    this.turn = 1
    this.checksum = 0
    this.commands = []
    this.battleLastCommandTime = Date.now()
    this.crowns = []
    this.clients = []
    this.goHomeCount = 0
    this.goHomePlayers = new Set()
    this.ended = false
    this.resultsSent = false
    this.battleType = '1v1'
    LogicBattle.activeBattles.set(this.id, this)
  }

  static activeBattles = new Map()

  static getNextBattleID () {
    let nextID = 1
    while (LogicBattle.activeBattles.has(nextID)) { nextID++ }
    return nextID
  }

  static getBattleById (battleID) { return LogicBattle.activeBattles.get(battleID) || null }

  async rejoinClient (client) {
    if (!client || !client.player) return false
    this.addClient(client)
    const opponent = this.getOpponent(client)
    await new StopHomeLogicMessage(client).send()
    await new UdpConnectionInfoMessage(client).send()
    await new SectorStateMessage(client, 1, opponent ? opponent.player : client.player).send()
    await new SectorHeartbeatMessage(client, this.turn, this.checksum, (this.commands || []).slice()).send()
    return true
  }

  addClient (client) {
    if (!client || !client.player) return false
    if (!this.clients.includes(client)) {
      this.clients.push(client)
      client.battle = this
      this.crowns.push(0)
    } else if (!client.battle) {
      client.battle = this
    }
    return true
  }

  async prepare (...clients) {
    for (const client of clients) {
      if (!client || !client.player) continue
      this.addClient(client)
      client.player.battleID = this.id
      client.player.markModified('battleID')
      await client.player.save()
    }
  }

  async start (seconds, ...players) {
    if (this.interval) return

    const activePlayers = players.length ? players : this.clients
    if (activePlayers.length < 2) return

    await this.prepare(...activePlayers)

    this.time = seconds
    this.turn = 0
    this.ended = false
    this.resultsSent = false
    let tickCount = 0

    this.interval = setInterval(async () => {
      if (this.ended) {
        clearInterval(this.interval)
        this.interval = null
        return
      }

      this.turn++
      tickCount++
      this.time--

      const pendingCommands = this.commands.splice(0)
      this.checksum = this.calculateChecksum(this.turn, pendingCommands)
      const battleClients = this.clients.filter(client => client && client.player)

      for (const client of battleClients) {
        client.tick = tickCount
        await new SectorHeartbeatMessage(client, this.turn, this.checksum, pendingCommands).send()
      }

      if (this.time <= 13 && !this.resultsSent) {
        this.resultsSent = true
        await this.finishBattle(battleClients)
      }
    }, 500)
  }

  async finishBattle (battleClients) {
    const clients = (battleClients || this.clients).filter(c => c && c.player)
    if (clients.length < 2) {
      await this.endBattle()
      return
    }

    const isFriendly = this.battleType === 'friendlyClan1v1' || this.battleType === 'friendly'

    for (const client of clients) {
      const opponent = clients.find(c => c.player.lowID !== client.player.lowID)
      if (!opponent) continue

      const ownCrowns = this.crowns[this.clients.indexOf(client)] || 0
      const opponentCrowns = this.crowns[this.clients.indexOf(opponent)] || 0

      let result = 0
      if (ownCrowns > opponentCrowns) result = 1
      else if (ownCrowns < opponentCrowns) result = 2
      else result = Math.random() < 0.5 ? 1 : 2

      let trophyChange = 0
      if (!isFriendly) {
        if (result === 1) {
          trophyChange = 30
          client.player.trophies = (client.player.trophies || 0) + trophyChange
          client.player.wins = (client.player.wins || 0) + 1
          if (ownCrowns >= 3) client.player.threeCrownWins = (client.player.threeCrownWins || 0) + 1
          client.player.crownChestCount = Math.min(10, (client.player.crownChestCount || 0) + Math.max(1, ownCrowns))
        } else {
          trophyChange = -20
          client.player.trophies = Math.max(0, (client.player.trophies || 0) + trophyChange)
          client.player.losses = (client.player.losses || 0) + 1
        }

        if (client.player.trophies > (client.player.highestTrophies || 0)) {
          client.player.highestTrophies = client.player.trophies
        }

        client.player.markModified('trophies')
        client.player.markModified('highestTrophies')
        client.player.markModified('wins')
        client.player.markModified('losses')
        client.player.markModified('threeCrownWins')
        client.player.markModified('crownChestCount')
        await client.player.save()
      }

      await new BattleResultMessage(client, {
        result,
        ownTrophies: trophyChange,
        opponentTrophies: result === 1 ? -20 : 30,
        ownCrowns,
        opponentCrowns,
        isFriendly
      }).send()
    }

    setTimeout(() => this.endBattle(), 2000)
  }

  async endBattle () {
    if (this.ended) return
    if (this.interval) {
      clearInterval(this.interval)
      this.interval = null
    }
    this.ended = true
    this.goHomePlayers.clear()
    this.goHomeCount = 0
    for (const client of this.clients) {
      if (!client || !client.player) continue
      client.player.battleID = 0
      client.player.markModified('battleID')
      await client.player.save()
      client.battle = null
    }

    LogicBattle.activeBattles.delete(this.id)
  }

  getOpponent (client) {
    return this.clients.find(candidate => candidate.player && client.player && candidate.player.lowID !== client.player.lowID) || null
  }

  isFriendlyClan1v1 () {
    return this.battleType === 'friendlyClan1v1'
  }

  stopBattle (client) {
    if (!client || !client.player) return false
    if (!this.goHomePlayers.has(client.player.lowID)) {
      this.goHomePlayers.add(client.player.lowID)
      this.goHomeCount++
    }
    if (this.goHomeCount >= this.clients.filter(candidate => candidate && candidate.player).length) {
      this.endBattle()
    }
    return true
  }

  sendEvent (event, from) {
    const eventclients = this.clients.filter(client => client && client !== from)
    for (const client of eventclients) new BattleEventMessage(client, event).send()
  }

  calculateChecksum (turn, commands) {
    let hash = 0x811c9dc5
    const mix = (value) => {
      const number = Number.isFinite(value) ? value : 0
      hash ^= (number & 0xff)
      hash = Math.imul(hash, 0x01000193)
      hash ^= ((number >> 8) & 0xff)
      hash = Math.imul(hash, 0x01000193)
      hash ^= ((number >> 16) & 0xff)
      hash = Math.imul(hash, 0x01000193)
      hash ^= ((number >> 24) & 0xff)
      hash = Math.imul(hash, 0x01000193)
    }
    mix(turn)
    mix(commands ? commands.length : 0)
    for (const command of commands || []) {
      mix(command && command.type ? command.type : 0)
      mix(command && command.tick ? command.tick : 0)
      mix(command && command.userId && command.userId.high ? command.userId.high : 0)
      mix(command && command.userId && command.userId.low ? command.userId.low : 0)
      mix(command && command.deckIndex ? command.deckIndex : 0)
      mix(command && command.card && command.card.high ? command.card.high : 0)
      mix(command && command.card && command.card.low ? command.card.low : 0)
      mix(command && command.spellIndex ? command.spellIndex : 0)
      mix(command && command.card && command.card.level ? command.card.level : 0)
      mix(command && command.coords && command.coords.x ? command.coords.x : 0)
      mix(command && command.coords && command.coords.y ? command.coords.y : 0)
    }
    let checksum = hash >>> 0
    while (checksum > 1000) { checksum = Math.floor(checksum / 10) }
    return checksum
  }

  getTime () { return this.time }
}

module.exports = LogicBattle
