const fs = require('fs')
const path = require('path')

class LogicScrollMessageFactory {
  constructor () {
    this.packets = {}

    const clientDir = path.join(__dirname, 'Messages', 'Client')
    if (!fs.existsSync(clientDir)) {
      fs.mkdirSync(clientDir, { recursive: true })
    }

    let files = []
    try {
      files = fs.readdirSync(clientDir)
    } catch (err) {
      console.log(err)
      return
    }

    files.forEach(e => {
      if (!e.endsWith('.js')) return
      try {
        const Packet = require(`./Messages/Client/${e.replace('.js', '')}`)
        const packetClass = new Packet()

        this.packets[packetClass.id] = Packet
      } catch (err) {
        console.log(`[SERVER] >> A wild error while initializing "${e.replace('.js', '')}" packet!`)
        console.log(err)
      }
    })
  }

  handle (id) {
    return this.packets[id]
  };

  getPackets () {
    return Object.keys(this.packets)
  }
}

module.exports = LogicScrollMessageFactory
