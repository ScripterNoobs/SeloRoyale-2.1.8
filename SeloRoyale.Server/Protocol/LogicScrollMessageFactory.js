const fs = require('fs')
const path = require('path')

class LogicScrollMessageFactory {
  constructor () {
    this.packets = {}
    const clientDir = path.join(__dirname, 'Messages', 'Client')

    let files = []
    try {
      files = fs.readdirSync(clientDir)
    } catch (err) {
      console.log(err)
      return
    }

    for (const e of files) {
      if (!e.endsWith('.js')) continue
      try {
        const Packet = require(path.join(clientDir, e))
        const packetClass = new Packet()
        if (this.packets[packetClass.id]) {
          console.log(`[SERVER] >> Duplicate message ID ${packetClass.id}: ${e} overwrites previous handler`)
        }
        this.packets[packetClass.id] = Packet
      } catch (err) {
        console.log(`[SERVER] >> A wild error while initializing "${e.replace('.js', '')}" packet!`)
        console.log(err)
      }
    }
  }

  handle (id) {
    return this.packets[id]
  }

  getPackets () {
    return Object.keys(this.packets)
  }
}

module.exports = LogicScrollMessageFactory
