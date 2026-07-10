# <p align="center">SeloRoyale</p>
# <p align="center">Clash Royale server for 2.1.8</p>

[![clash royale](https://img.shields.io/badge/Clash%20Royale-2.1.8-brightred.svg?style=flat)](https://github.com/Greedycell/AstralRoyale/releases/tag/Clients)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)

# Warning: This project is not finished yet and is not ready for production use.

#### A Node.js Clash Royale private server (v2.1.8)

## How to start

#### Requirements:
  - [Node.js](https://nodejs.org)
  - [MongoDB](https://www.mongodb.com/) running locally

###### Building the main server:
```
cd SeloRoyale.Server
npm install
```

###### Running the main server:
```
node .
```

###### Building the battle server: (OPTIONAL)
```
cd SeloRoyale.Battle
npm install
node .
```

###### Building the content server: (OPTIONAL)
```
cd SeloRoyale.Content
npm install
node .
```

Default ports:
- Game TCP: `9339`
- Battle UDP: `9449`
- Content HTTP: `9340`

Configure the server in `SeloRoyale.Server/config.json`.

## Need help?
Join our [Discord server](https://discord.gg/SSTYzbxwtp) or open an issue.

![screen](/Screens/game.png)

## Credits
Core created by [tailsjs](https://github.com/tailsjs/nodebrawl-core)
