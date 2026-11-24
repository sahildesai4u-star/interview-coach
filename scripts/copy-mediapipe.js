// Copies MediaPipe's WebAssembly files into /public so they are served from our own domain.
const fs = require("fs");
const path = require("path");
const src = path.join(__dirname, "..", "node_modules", "@mediapipe", "tasks-vision", "wasm");
const dest = path.join(__dirname, "..", "public", "mediapipe");
if (fs.existsSync(src)) {
  fs.mkdirSync(dest, { recursive: true });
  for (const f of fs.readdirSync(src)) fs.copyFileSync(path.join(src, f), path.join(dest, f));
}
