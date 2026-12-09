import http from "node:http";
import { routeRequest } from "./src/router.js";

const PORT = Number(process.env.PORT || 3040);

export function createAppServer(deps = {}) {
  return http.createServer((req, res) => {
    routeRequest(req, res, deps).catch((err) => {
      res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: err.message }));
    });
  });
}

if (process.argv[1] && process.argv[1].endsWith("server.js")) {
  const server = createAppServer();
  server.listen(PORT, () => {
    console.log(`LaunchAtlas x402 listening on http://127.0.0.1:${PORT}`);
  });
}
