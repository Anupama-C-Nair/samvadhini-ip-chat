import dgram from 'dgram';

const socket = dgram.createSocket('udp4');

socket.on('message', (msg, rinfo) => {
  console.log('📡 Received discovery:', msg.toString());

  const response = Buffer.from('SIMULATED_DEVICE');

  socket.send(response, rinfo.port, rinfo.address, () => {
    console.log('✅ Responded to', rinfo.address);
  });
});

socket.bind(41234, () => {
  console.log('🚀 UDP simulator running on port 41234');
});