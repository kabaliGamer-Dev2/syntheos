import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve("design/source");
const PORT = Number(process.env.DESIGN_PORT ?? 8090);
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript" };

const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url ?? "/").split("?")[0]);
  const name = url === "/" ? "00-landing.html" : url.replace(/^\//, "");
  const file = path.join(ROOT, name);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) {
    res.writeHead(404).end("not found");
    return;
  }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`design source on http://127.0.0.1:${PORT}`);
});
