const PiranhaMessage = require('../../PiranhaMessage')
const LogicAllianceSettingsChangedCommand = require('../../Commands/Server/LogicAllianceSettingsChangedCommand')
const LogicSwapSpellsCommand = require('../../Commands/Client/LogicSwapSpellsCommand')
const LogicClaimQuestRewardCommand = require('../../Commands/Client/LogicClaimQuestRewardCommand')
const LogicSelectDeckCommand = require('../../Commands/Client/LogicSelectDeckCommand')
const LogicRefreshAchievementsCommand = require('../../Commands/Client/LogicRefreshAchievementsCommand')
const LogicStartSurvivalMatchmakeCommand = require('../../Commands/Client/LogicStartSurvivalMatchmakeCommand')
const LogicCollectFreeChestCommand = require('../../Commands/Client/LogicCollectFreeChestCommand')
const LogicCreateGameRoomCommand = require('../../Commands/Client/LogicCreateGameRoomCommand')
const LogicKickAllianceMemberCommand = require('../../Commands/Client/LogicKickAllianceMemberCommand')
const LogicBuyChestCommand = require('../../Commands/Client/LogicBuyChestCommand')
const LogicSpeedUpExploringCommand = require('../../Commands/Client/LogicSpeedUpExploringCommand')
const LogicBuyShopCycleItemCommand = require('../../Commands/Client/LogicBuyShopCycleItemCommand')
const LogicCopyDeckCommand = require('../../Commands/Client/LogicCopyDeckCommand')
const LogicUpgradeSpellCommand = require('../../Commands/Client/LogicUpgradeSpellCommand')
const LogicStartMatchmakeCommand = require('../../Commands/Client/LogicStartMatchmakeCommand')
const LogicCollectMultiWinChestCommand = require('../../Commands/Client/LogicCollectMultiWinChestCommand')
const LogicStartGameRoomMatchmakeCommand = require('../../Commands/Client/LogicStartGameRoomMatchmakeCommand')

class EndClientTurnMessage extends PiranhaMessage {
  constructor (bytes, client) {
    super(bytes)
    this.client = client
    this.id = 18688
    this.version = 1
  }

  async decode () {
    this.data = {}

    this.data.Tick = this.readVInt()
    this.data.Checksum = this.readVInt()
    this.data.Count = this.readVInt()
    this.data.CommandID = this.readVInt()
  }

  async process () {
    if (!this.client.player) return

    const Commands = {
      341: LogicAllianceSettingsChangedCommand,
      504: LogicStartSurvivalMatchmakeCommand,
      505: LogicSwapSpellsCommand,
      509: LogicStartSurvivalMatchmakeCommand,
      510: LogicClaimQuestRewardCommand,
      512: LogicSelectDeckCommand,
      516: LogicCollectFreeChestCommand,
      518: LogicRefreshAchievementsCommand,
      533: LogicCreateGameRoomCommand,
      537: LogicKickAllianceMemberCommand,
      539: LogicBuyChestCommand,
      543: LogicSpeedUpExploringCommand,
      544: LogicBuyShopCycleItemCommand,
      575: LogicStartGameRoomMatchmakeCommand,
      580: LogicCopyDeckCommand,
      592: LogicUpgradeSpellCommand,
      594: LogicStartMatchmakeCommand,
      595: LogicCollectMultiWinChestCommand
    }

    const commandId = Number(this.data.CommandID)
    if (!Number.isFinite(commandId) || commandId <= 0) return

    if (commandId in Commands) {
      const command = new Commands[commandId]()
      this.client.log(`Command ${commandId} (${command.constructor.name}) handled!`)
      await command.decode(this)
      await command.process(this)
    } else if (commandId > 422 && commandId < 600) {
      this.client.log(`Command ${commandId} isn't handled!`)
    }
  }
}

module.exports = EndClientTurnMessage
