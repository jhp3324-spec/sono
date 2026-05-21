const express = require('express');
const { WebSocketServer } = require('ws');
const { execSync, spawn } = require('child_process');
const http = require('http');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

app.use(express.static(path.join(__dirname, 'public')));

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'system', text: '✅ 연결됨' }));

  ws.on('message', async (data) => {
    const { message } = JSON.parse(data);
    ws.send(JSON.stringify({ type: 'user', text: message }));
    ws.send(JSON.stringify({ type: 'system', text: '⏳ 처리 중...' }));

    try {
      const child = spawn('claude', ['-p', message], {
        shell: true,
        env: { ...process.env }
      });

      let response = '';
      child.stdout.on('data', d => { response += d.toString(); });
      child.stderr.on('data', d => { response += d.toString(); });

      child.on('close', () => {
        ws.send(JSON.stringify({ type: 'assistant', text: response.trim() || '(응답 없음)' }));
      });
    } catch (e) {
      ws.send(JSON.stringify({ type: 'error', text: '오류: ' + e.message }));
    }
  });
});

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
  const { networkInterfaces } = require('os');
  const nets = networkInterfaces();
  let localIP = 'localhost';
  for (const iface of Object.values(nets)) {
    for (const net of iface) {
      if (net.family === 'IPv4' && !net.internal) {
        localIP = net.address;
      }
    }
  }
  console.log(`서버 실행 중`);
  console.log(`PC:     http://localhost:${PORT}`);
  console.log(`핸드폰: http://${localIP}:${PORT}`);
});
