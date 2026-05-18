<template>
  <div class="app-shell">
    <aside class="sidebar">
      <h1>LAN Chat App</h1>
      <p class="tagline">Offline desktop chat with LAN discovery</p>

      <div class="device-box">
        <p class="section-title">This Device</p>
        <h3>{{ currentDevice.name || 'Loading...' }}</h3>
        <p><strong>IP:</strong> {{ currentDevice.ip || '-' }}</p>
        <p><strong>Chat Port:</strong> {{ currentDevice.chatPort || '-' }}</p>
      </div>

      <div class="device-box small">
        <p class="section-title">Discovery Status</p>
        <p>{{ statusMessage }}</p>
      </div>
    </aside>

    <main class="content">
      <div class="card">
        <div class="header-row">
          <div>
            <p class="label">Phase 2</p>
            <h2>Available LAN Devices</h2>
            <p class="description">
              Devices on the same network announce themselves using UDP broadcast.
              Select one of them for chat in the next phase.
            </p>
          </div>

          <button class="refresh-btn" @click="refreshDevices">
            Refresh
          </button>
        </div>

        <div class="port-box">
          <label for="chatPort">Local Chat Port</label>
          <input
            id="chatPort"
            v-model.number="chatPort"
            type="number"
            min="1"
            max="65535"
          />
          <button class="primary-btn" @click="initializeDiscovery">
            Start Discovery
          </button>
        </div>

        <div class="device-list">
          <div v-if="devices.length === 0" class="empty-state">
            No LAN devices discovered yet.
          </div>

          <div v-for="device in devices" :key="device.id" class="device-card">
            <div class="device-info">
              <h3>{{ device.name }}</h3>
              <p><strong>IP:</strong> {{ device.ip }}</p>
              <p><strong>Chat Port:</strong> {{ device.chatPort }}</p>
            </div>
            <button class="connect-btn" @click="selectDevice(device)">
              Select for Chat
            </button>
          </div>
        </div>

        <div class="manual-box">
          <p class="manual-title">Manual Fallback</p>
          <p class="manual-desc">
            If discovery is blocked by firewall or network rules, we can still
            connect manually by IP in the next phase.
          </p>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';

const currentDevice = ref({
  name: '',
  ip: '',
  chatPort: 3000
});

const devices = ref([]);
const statusMessage = ref('Not started');
const chatPort = ref(3000);

// Start LAN discovery
async function initializeDiscovery() {
  if (!chatPort.value || chatPort.value < 1 || chatPort.value > 65535) {
    statusMessage.value = 'Please enter a valid local chat port.';
    return;
  }

  try {
    await window.electronAPI.startDiscovery(chatPort.value);
    currentDevice.value = await window.electronAPI.getCurrentDevice();
    statusMessage.value = 'Discovery started successfully.';
    await refreshDevices();
  } catch (error) {
    console.error(error);
    statusMessage.value = 'Failed to start discovery.';
  }
}

async function refreshDevices() {
  try {
    const result = await window.electronAPI.getDiscoveredDevices();
    devices.value = result;
  } catch (error) {
    console.error('Failed to refresh devices:', error);
  }
}

function selectDevice(device) {
  currentDevice.value = device;
  statusMessage.value = `Selected ${device.name} for chat.`;
}

onMounted(async () => {
  try {
    currentDevice.value = await window.electronAPI.getCurrentDevice();
  } catch (error) {
    console.error('Failed to load current device info:', error);
  }
});
</script>

<style scoped>
* {
  box-sizing: border-box;
}

.app-shell {
  display: grid;
  grid-template-columns: 300px 1fr;
  min-height: 100vh;
  font-family: Arial, sans-serif;
  background: #f3f6fb;
  color: #1f2937;
}

.sidebar {
  background: #111827;
  color: #fff;
  padding: 24px;
}

.sidebar h1 {
  margin: 0 0 8px;
  font-size: 26px;
}

.tagline {
  margin: 0 0 24px;
  color: #cbd5e1;
  line-height: 1.5;
  font-size: 14px;
}

.device-box {
  background: #1f2937;
  border-radius: 14px;
  padding: 18px;
  margin-bottom: 16px;
}

.device-box.small {
  font-size: 14px;
}

.section-title {
  margin: 0 0 8px;
  font-size: 12px;
  text-transform: uppercase;
  color: #9ca3af;
  letter-spacing: 1px;
}

.device-box h3 {
  margin: 0 0 10px;
  font-size: 20px;
  word-break: break-word;
}

.device-box p {
  margin: 6px 0;
}

.content {
  padding: 36px;
  display: flex;
  justify-content: center;
  align-items: flex-start;
}

.card {
  width: 100%;
  max-width: 920px;
  background: #fff;
  border-radius: 20px;
  padding: 30px;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.08);
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
}

.label {
  margin: 0 0 8px;
  font-size: 12px;
  text-transform: uppercase;
  color: #6b7280;
  letter-spacing: 1px;
}

.card h2 {
  margin: 0 0 10px;
  font-size: 30px;
}

.description {
  margin: 0 0 24px;
  line-height: 1.6;
  color: #4b5563;
}

.refresh-btn,
.primary-btn,
.connect-btn {
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 600;
}

.refresh-btn {
  background: #e5e7eb;
  color: #111827;
  padding: 12px 16px;
}

.primary-btn {
  background: #111827;
  color: white;
  padding: 12px 16px;
}

.connect-btn {
  background: #2563eb;
  color: white;
  padding: 12px 16px;
}

.port-box {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 12px;
  background: #f9fafb;
  border-radius: 14px;
  padding: 18px;
  margin-bottom: 24px;
}

.port-box label {
  font-weight: 600;
  min-width: 120px;
}

.port-box input {
  width: 160px;
  padding: 11px 12px;
  border: 1px solid #d1d5db;
  border-radius: 10px;
}

.device-list {
  display: grid;
  gap: 16px;
}

.empty-state {
  background: #f9fafb;
  padding: 20px;
  border-radius: 12px;
  color: #6b7280;
}

.device-card {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  align-items: center;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  padding: 18px;
}

.device-info h3 {
  margin: 0 0 8px;
  font-size: 20px;
}

.device-info p {
  margin: 4px 0;
  color: #374151;
}

.selected-box {
  margin-top: 24px;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 14px;
  padding: 18px;
}

.selected-label {
  font-size: 12px;
  text-transform: uppercase;
  color: #1d4ed8;
  letter-spacing: 1px;
  margin-bottom: 6px;
}

.selected-box h3 {
  margin: 0 0 8px;
}

.next-note {
  margin-top: 10px;
  color: #1e40af;
}

.manual-box {
  margin-top: 24px;
  padding: 18px;
  border-radius: 14px;
  background: #f9fafb;
}

.manual-title {
  margin: 0 0 8px;
  font-weight: 700;
}

.manual-desc {
  margin: 0;
  color: #4b5563;
  line-height: 1.6;
}
</style>