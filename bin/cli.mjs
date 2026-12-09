#!/usr/bin/env node
import { auditLaunchReadiness } from "../src/analyzer.js";
import { CANONICAL_URL } from "../src/config.js";
import { filterDirectories } from "../src/directories.js";
import { handleMcpRequest } from "../src/mcp.js";

const args = process.argv.slice(2);

if (args.includes("--stdio")) {
  let buf = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", async (chunk) => {
    buf += chunk;
    const lines = buf.split("\n");
    buf = lines.pop() || "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const body = JSON.parse(trimmed);
        const out = await handleMcpRequest({ body, headers: {}, baseUrl: CANONICAL_URL });
        if (out.status !== 204 && out.body) {
          process.stdout.write(JSON.stringify(out.body) + "\n");
        }
      } catch (err) {
        process.stdout.write(
          JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } }) + "\n"
        );
      }
    }
  });
} else if (args.includes("--directories")) {
  const catIdx = args.indexOf("--category");
  const category = catIdx >= 0 ? args[catIdx + 1] : "all";
  console.log(JSON.stringify(filterDirectories({ category, maxCostUsd: args.includes("--free") ? 0 : null }), null, 2));
} else if (args.includes("--scan")) {
  const url = args[args.indexOf("--scan") + 1];
  const report = await auditLaunchReadiness(url, { sample: args.includes("--sample") });
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log("LaunchAtlas x402 CLI\n  --stdio                 Start stdio MCP server\n  --scan <url> [--sample] Audit launch readiness\n  --directories [--free]  List audited AI/SaaS/MCP directories");
}
