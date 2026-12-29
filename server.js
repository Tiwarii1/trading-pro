const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const PORT = 4175;
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".json": "application/manifest+json; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8"
};

http.createServer((req, res) => {
  const cleanUrl = (req.url || "/").split("?")[0];
  const filePath = path.join(__dirname, cleanUrl === "/" ? "index.html" : cleanUrl);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
}).listen(PORT, "0.0.0.0", () => {
  console.log("\nTrading Pro Server ON (G:\\trading-pro):");
  console.log(`  PC:    http://localhost:${PORT}`);
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === "IPv4" && !net.internal) {
        console.log(`  Phone: http://${net.address}:${PORT}`);
      }
    }
  }
  console.log("");
});
