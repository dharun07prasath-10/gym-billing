const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = 8080;
const HOST = '0.0.0.0';

// Find Wi-Fi or LAN IPv4 address
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

const localIP = getLocalIP();

const server = http.createServer((req, res) => {
  let filePath = path.join(__dirname, req.url === '/' ? 'demo.html' : req.url);

  // If path doesn't exist, fallback to demo.html
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(__dirname, 'demo.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
  };

  const contentType = mimeTypes[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Error loading ' + req.url);
    } else {
      res.writeHead(200, {
        'Content-Type': contentType,
        'Access-Control-Allow-Origin': '*'
      });
      res.end(content);
    }
  });
});

server.listen(PORT, HOST, () => {
  console.log('\n========================================================');
  console.log('   BATTLE FITNESS — LIVE MOBILE & DESKTOP SERVER');
  console.log('   Location: Kilvelur, Tamil Nadu, India');
  console.log('========================================================\n');
  console.log(`📡 Local Computer Link : http://localhost:${PORT}`);
  console.log(`📱 MOBILE PHONE LINK   : http://${localIP}:${PORT}\n`);
  console.log('--------------------------------------------------------');
  console.log('👉 On your Android phone or iPhone connected to Wi-Fi:');
  console.log(`   Type in Chrome / Safari: http://${localIP}:${PORT}`);
  console.log('--------------------------------------------------------\n');
  console.log('Server is running. Press Ctrl+C in this terminal to stop.');
});

