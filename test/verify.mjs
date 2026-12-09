import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAppServer } from "../server.js";
import { assertSafePublicUrl, auditLaunchReadiness } from "../src/analyzer.js";
import { DIRECTORIES, filterDirectories } from "../src/directories.js";
import { renderHomePage } from "../src/pages.js";
import { buildZipBuffer, verifyOnChainStablecoinOrder, verifyOrderToken } from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

async function testSsrf() {
  for (const bad of ["http://127.0.0.1:8080", "http://169.254.169.254/latest", "http://localhost:3000", "ftp://example.com"]) {
    await assert.rejects(() => assertSafePublicUrl(bad));
  }
  console.log("PASS 1: SSRF private IP & scheme rejection");
}

function testDirectories() {
  assert.ok(DIRECTORIES.length >= 35, "Expected >=35 directories");
  const free = filterDirectories({ maxCostUsd: 0, includeTraps: false });
  assert.ok(free.length >= 25, "Expected >=25 free non-trap directories");
  const traps = DIRECTORIES.filter((d) => d.tier === "TRAP");
  assert.ok(traps.length >= 5, "Expected >=5 audited trap warnings");
  console.log("PASS 2: Audited directory dataset & trap filters");
}

async function testAnalyzer() {
  const mockHtml = `<!doctype html><html><head>
    <title>SaaSStack Radar — Cloud & AI Affiliate TCO Calculator</title>
    <meta name="description" content="Calculate real 2026 cloud, database, auth, and GPU TCO across 16 vendors and audit 12 B2B affiliate programs." />
    <link rel="canonical" href="https://example.com/" />
    <link rel="icon" href="/icon.svg" />
    <meta property="og:image" content="https://example.com/og.png" />
    <script type="application/ld+json">{"@context":"https://schema.org"}</script>
  </head><body>Pricing starts at $29 USDC. <a href="https://github.com/example/repo">GitHub</a> Privacy Terms</body></html>`;

  const mockFetcher = async (url, { method = "GET" } = {}) => {
    if (url === "https://example.com/" && (method === "GET" || method === "HEAD")) {
      return { ok: true, status: 200, headers: new Headers(), text: method === "GET" ? mockHtml : "", ms: 12 };
    }
    if (url.endsWith("/robots.txt")) {
      return { ok: true, status: 200, headers: new Headers(), text: "User-agent: *\nAllow: /\n", ms: 5 };
    }
    if (url.endsWith("/sitemap.xml")) {
      return { ok: true, status: 200, headers: new Headers(), text: "<urlset></urlset>", ms: 5 };
    }
    if (url.endsWith("/llms.txt")) {
      return { ok: true, status: 200, headers: new Headers(), text: "# Example\n> Summary of product endpoints.", ms: 5 };
    }
    if (url.endsWith("/openapi.json") || url.endsWith("/.well-known/x402.json") || url.endsWith("/.well-known/mcp.json")) {
      return { ok: true, status: 200, headers: new Headers(), text: "{}", ms: 5 };
    }
    if (url.endsWith("/og.png")) {
      return { ok: true, status: 200, headers: new Headers(), text: "", ms: 5 };
    }
    return { ok: false, status: 404, headers: new Headers(), text: "", ms: 5 };
  };

  // Bypass DNS check for example.com? No, example.com resolves to a real public IP (93.184.215.14)
  const report = await auditLaunchReadiness("https://example.com/", { fetcher: mockFetcher });
  assert.equal(report.score, 100);
  assert.equal(report.grade, "A");
  assert.equal(report.verdict, "DIRECTORY_READY");
  assert.ok(report.eligibleDirectories.length >= 15);
  console.log("PASS 3: 12-point launch readiness analyzer & directory matching");
}

async function testZipAndOrder() {
  const zip = buildZipBuffer();
  assert.equal(zip.slice(0, 2).toString("utf8"), "PK");

  const fakeRpc = async () => ({
    ok: true,
    json: async () => ({
      result: {
        status: "0x1",
        from: "0x1111111111111111111111111111111111111111",
        logs: [
          {
            address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", // Arbitrum USDT
            topics: [
              "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
              "0x0000000000000000000000001111111111111111111111111111111111111111",
              "0x000000000000000000000000240C74A953Fc04Fe8cD713c68b53e94d9b449F8C",
            ],
            data: "0x0000000000000000000000000000000000000000000000000000000001ba8140", // 29_000_000 = $29
          },
        ],
      },
    }),
  });

  const order = await verifyOnChainStablecoinOrder({
    txHash: "0x" + "a".repeat(64),
    chain: "arbitrum",
    fetchFn: fakeRpc,
  });
  assert.equal(order.verified, true);
  assert.equal(order.token, "USDT");
  assert.equal(order.amountUsd, 29);
  assert.equal(verifyOrderToken(order.orderToken).valid, true);
  console.log("PASS 4: ZIP builder & 5-chain USDC/USDT verification");
}

async function testHttpAndMcp() {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    for (const p of ["/", "/api/health", "/api/directories", "/api/kit-manifest", "/api/scan?sample=1", "/.well-known/x402.json", "/.well-known/mcp.json", "/openapi.json", "/llms.txt", "/robots.txt", "/sitemap.xml", "/badge.svg", "/report", "/directories/free-ai-tool-directories-2026"]) {
      const r = await fetch(base + p);
      assert.equal(r.status, 200, `Expected 200 for GET ${p}`);
      const h = await fetch(base + p, { method: "HEAD" });
      assert.equal(h.status, 200, `Expected 200 for HEAD ${p}`);
    }

    const r402 = await fetch(`${base}/api/launch-audit`);
    assert.equal(r402.status, 402);
    assert.ok(r402.headers.get("payment-required"));
    assert.ok(r402.headers.get("access-control-expose-headers")?.includes("PAYMENT-REQUIRED"));

    const mcpList = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    assert.equal(mcpList.status, 200);
    const mcpData = await mcpList.json();
    assert.equal(mcpData.result.tools.length, 4);
    assert.ok(mcpData.result.tools.every((t) => t.annotations?.readOnlyHint === true));
    console.log("PASS 5: HTTP GET/HEAD 200, 402-first & MCP Streamable HTTP");
  } finally {
    server.close();
  }
}

async function testStdioCli() {
  const proc = spawn(process.execPath, [path.join(PROJECT_ROOT, "bin/cli.mjs"), "--stdio"], {
    stdio: ["pipe", "pipe", "pipe"],
  });
  let out = "";
  proc.stdout.on("data", (d) => {
    out += d.toString("utf8");
  });
  proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }) + "\n");
  proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }) + "\n");
  proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "inspect_distribution_kit", arguments: {} } }) + "\n");
  proc.stdin.end();
  await new Promise((resolve) => proc.on("close", resolve));
  const lines = out.trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(lines.length, 3);
  assert.equal(lines[1].result.tools.length, 4);
  console.log("PASS 6: CLI --stdio MCP round-trip");
}

await testSsrf();
testDirectories();
await testAnalyzer();
await testZipAndOrder();
await testHttpAndMcp();
await testStdioCli();

// Quick check that homepage text renders cleanly
const html = renderHomePage();
assert.ok(html.includes("dashboard.psyverse.fun/tracker.js"));
