import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'
import dgram from 'dgram'
import os from 'os'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const discoveryPort = 41234
const defaultChatPort = 3000
const broadcastAddress = '255.255.255.255'

let mainWindow = null
let socket = null
let discoveryStarted = false

const devices = []

function getLocalIpAddress() {
  const interfaces = os.networkInterfaces()

  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name] || []) {
      const isIPv4 = net.family === 'IPv4' || net.family === 4

      if (isIPv4 && !net.internal) {
        return net.address
      }
    }
  }

  return ''
}

function createUdpSocket() {
  return new Promise((resolve, reject) => {
    if (socket) {
      resolve()
      return
    }

    socket = dgram.createSocket('udp4')

    socket.on('error', (err) => {
      console.error('UDP socket error:', err)
    })

    socket.on('message', (msg, rinfo) => {
      const message = msg.toString()

      console.log(`Device discovered: ${rinfo.address}:${rinfo.port} - ${message}`)

      const existing = devices.find((device) => device.ip === rinfo.address)

      const device = {
        id: rinfo.address,
        name: message,
        ip: rinfo.address,
        chatPort: defaultChatPort,
        lastSeen: Date.now()
      }

      if (existing) {
        existing.name = device.name
        existing.ip = device.ip
        existing.chatPort = device.chatPort
        existing.lastSeen = device.lastSeen
      } else {
        devices.push(device)
      }
    })

    socket.bind(discoveryPort, () => {
      try {
        socket.setBroadcast(true)
        console.log(`UDP discovery socket ready on port ${discoveryPort}`)
        resolve()
      } catch (error) {
        console.error('Failed to enable UDP broadcast:', error)
        reject(error)
      }
    })
  })
}

function sendDiscoveryMessage(chatPort) {
  return new Promise((resolve, reject) => {
    if (!socket) {
      reject(new Error('UDP socket is not initialized'))
      return
    }

    const message = Buffer.from(`SAMVADINI_DEVICE:${chatPort}`)

    socket.send(
      message,
      0,
      message.length,
      discoveryPort,
      broadcastAddress,
      (error) => {
        if (error) {
          console.error('Discovery broadcast send error:', error)
          reject(error)
        } else {
          console.log('Discovery broadcast sent')
          resolve()
        }
      }
    )
  })
}

ipcMain.handle('start-discovery', async (_event, chatPort) => {
  try {
    console.log('Starting discovery. Chat port:', chatPort)

    await createUdpSocket()
    discoveryStarted = true
    await sendDiscoveryMessage(chatPort || defaultChatPort)

    return { success: true }
  } catch (error) {
    console.error('start-discovery failed:', error)
    throw error
  }
})

ipcMain.handle('get-discovered-devices', async () => {
  return devices
})

ipcMain.handle('get-current-device', async () => {
  return {
    name: os.hostname(),
    ip: getLocalIpAddress(),
    chatPort: defaultChatPort,
    discoveryStarted
  }
})

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js')
    }
  })

  const isDev = !app.isPackaged

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.webContents.openDevTools()

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    console.log('Failed to load:', errorCode, errorDescription)
  })

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.log('Renderer crashed:', details)
  })
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (socket) {
    socket.close()
    socket = null
  }

  if (process.platform !== 'darwin') {
    app.quit()
  }
})