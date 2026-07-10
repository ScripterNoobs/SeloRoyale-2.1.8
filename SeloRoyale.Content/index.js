const express = require("express")
const fs = require("fs")
const path = require("path")
const crypto = require("crypto")

const GamefilesFolder = path.join(__dirname, "../SeloRoyale.Server/Gamefiles")
const updateFolder = path.join(GamefilesFolder, "update")
fs.mkdirSync(updateFolder, { recursive: true })

function getPatchDirs () {
  return fs.readdirSync(updateFolder, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => {
      const full = path.join(updateFolder, d.name)
      return { name: d.name, full, mtime: fs.statSync(full).mtimeMs }
    })
    .sort((a, b) => b.mtime - a.mtime)
}

function cleanOldPatches (keep = 3) {
  const patches = getPatchDirs()
  for (const patch of patches.slice(keep)) {
    fs.rmSync(patch.full, { recursive: true, force: true })
  }
}

function createPatch () {
  const patchName = crypto.randomBytes(20).toString("hex")
  const patchFolder = path.join(updateFolder, patchName)
  fs.mkdirSync(patchFolder, { recursive: true })

  for (const item of fs.readdirSync(GamefilesFolder)) {
    if (item === "update") continue
    fs.cpSync(path.join(GamefilesFolder, item), path.join(patchFolder, item), { recursive: true })
  }

  const fingerprintJSON = path.join(GamefilesFolder, "fingerprint.json")
  if (fs.existsSync(fingerprintJSON)) {
    const data = JSON.parse(fs.readFileSync(fingerprintJSON, "utf8"))
    data.sha = patchName
    data.version = data.version.split(".").map((value, index, array) =>
      index === array.length - 1 ? +value + 1 : value
    ).join(".")
    fs.writeFileSync(path.join(patchFolder, "fingerprint.json"), JSON.stringify(data, null, 4))
  }

  return patchName
}

let patches = getPatchDirs()
if (patches.length === 0) {
  const name = createPatch()
  console.log(`Created new content patch: ${name}`)
} else {
  console.log(`Reusing existing content patch: ${patches[0].name}`)
}

cleanOldPatches(3)

const expressServer = express()
expressServer.get("/", (_req, res) => {
  res.send("SeloRoyale Content OK")
})
expressServer.use(express.static(updateFolder))
expressServer.listen(9340, "127.0.0.1", () => {
  console.log("Content server listening on 127.0.0.1:9340")
})
