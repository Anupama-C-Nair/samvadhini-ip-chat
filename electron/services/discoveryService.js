const dgram = require('dgram');
const os = require('os');

class DiscoveryService {
  constructor() {
    this.broadcastPort = 41234;
    this.chatPort = 3000;
    this.broadcastAddress = '255.255.255.255';
    this.socket = null;
    this.broadcastInterval = null;
    this.cleanupInterval = null;
    this.devices = new Map();
    this.hostname = os.hostname();
    this.localIp = this.getLocalIPv4();
  }

  getLocalIPv4() {
    const interfaces = os.networkInterfaces();

    for (const interfaceName of Object.keys(interfaces)) {
      for (const net of interfaces[interfaceName]) {
        const isIPv4 = net.family === 'IPv4' || net.family === 4;
        if (isIPv4 && !net.internal) {
          return net.address;
        }
      }
    }

    return '127.0.0.1';
  }

  start(chatPort = 3000) {
    if (this.socket) {
      return;
    }

    this.chatPort = chatPort;
    this.localIp = this.getLocalIPv4();

    this.socket = dgram.createSocket('udp4');

    this.socket.on('error', (error) => {
      console.error('Discovery socket error:', error);
    });

    this.socket.on('message', (msg, rinfo) => {
      try {
        const payload = JSON.parse(msg.toString());

        if (payload.type !== 'LAN_CHAT_DISCOVERY') {
          return;
        }

        const isSelf =
          payload.ip === this.localIp &&
          payload.name === this.hostname &&
          Number(payload.chatPort) === Number(this.chatPort);

        if (isSelf) {
          return;
        }

        const id = `${payload.ip}:${payload.chatPort}`;

        this.devices.set(id, {
          id,
          name: payload.name,
          ip: payload.ip,
          chatPort: payload.chatPort,
          lastSeen: Date.now()
        });
      } catch (error) {
        console.error('Failed to parse discovery message:', error);
      }
    });

    this.socket.bind(this.broadcastPort, () => {
      try {
        this.socket.setBroadcast(true);
        this.broadcastPresence();
      } catch (error) {
        console.error('Failed to initialize discovery broadcast:', error);
      }
    });

    this.broadcastInterval = setInterval(() => {
      this.broadcastPresence();
    }, 3000);

    this.cleanupInterval = setInterval(() => {
      this.cleanupStaleDevices();
    }, 5000);
  }

  broadcastPresence() {
    if (!this.socket) {
      return;
    }

    const payload = {
      type: 'LAN_CHAT_DISCOVERY',
      name: this.hostname,
      ip: this.localIp,
      chatPort: this.chatPort,
      timestamp: Date.now()
    };

    const message = Buffer.from(JSON.stringify(payload));

    this.socket.send(
      message,
      0,
      message.length,
      this.broadcastPort,
      this.broadcastAddress,
      (error) => {
        if (error) {
          console.error('Broadcast send error:', error);
        }
      }
    );
  }

  cleanupStaleDevices() {
    const now = Date.now();
    const staleAfterMs = 10000;

    for (const [id, device] of this.devices.entries()) {
      if (now - device.lastSeen > staleAfterMs) {
        this.devices.delete(id);
      }
    }
  }

  getDevices() {
    return Array.from(this.devices.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }

  getCurrentDevice() {
    return {
      name: this.hostname,
      ip: this.localIp,
      chatPort: this.chatPort
    };
  }

  stop() {
    if (this.broadcastInterval) {
      clearInterval(this.broadcastInterval);
      this.broadcastInterval = null;
    }

    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }

    if (this.socket) {
      try {
        this.socket.close();
      } catch (error) {
        console.error('Error closing discovery socket:', error);
      }
      this.socket = null;
    }

    this.devices.clear();
  }
}

module.exports = new DiscoveryService();