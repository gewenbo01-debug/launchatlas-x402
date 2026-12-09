/**
 * Machine-readable discovery documents & XML sitemap for LaunchAtlas x402.
 */

import { GUIDE_SLUGS, PAY_TO_ADDRESS, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";

export function buildX402Discovery(baseUrl) {
  return {
    version: 2,
    service: SERVICE_ID,
    name: SERVICE_NAME,
    network: "eip155:8453",
    payTo: PAY_TO_ADDRESS,
    resources: [`${baseUrl}/api/launch-audit`],
    endpoints: [
      {
        path: "/api/launch-audit",
        method: "GET",
        priceUsd: PRICING.launchAuditUsd,
        amountAtomic: PRICING.launchAuditAtomic,
        description:
          "12-point SSRF-safe launch readiness preflight + eligible 36+ AI/SaaS/MCP directory plan & generated llms.txt/robots.txt ($0.01 Base USDC).",
      },
    ],
    freeEndpoints: ["/api/health", "/api/directories", "/api/scan", "/api/kit-manifest", "/mcp"],
  };
}

export function buildOpenApiSpec(baseUrl) {
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Verified AI, SaaS, MCP & x402 Launch Directory Radar: 36+ audited free vs paid-trap directories, 12-point launch readiness preflight, and Distribution Kit.",
      "x-guidance":
        "Use FREE GET /api/directories or GET /api/scan?url=https://example.com for instant directory filtering & launch readiness checks. Use PAID GET /api/launch-audit?url=https://example.com ($0.01 Base USDC via x402) for machine-verified deep launch plan + generated llms.txt.",
      contact: {
        name: "GeWenbo (gewenbo.eth)",
        url: "https://psyverse.fun/payment",
      },
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: { operationId: "healthCheck", summary: "Service health", security: [], responses: { 200: { description: "OK" } } },
      },
      "/api/directories": {
        get: {
          operationId: "listDirectories",
          summary: "Filter 36+ audited AI, SaaS, MCP & x402 launch directories and paid-trap warnings",
          security: [],
          parameters: [
            { name: "category", in: "query", required: false, schema: { type: "string" } },
            { name: "maxCostUsd", in: "query", required: false, schema: { type: "number" } },
          ],
          responses: { 200: { description: "Filtered audited directory list" } },
        },
      },
      "/api/scan": {
        get: {
          operationId: "scanLaunchReadinessFree",
          summary: "Free 12-point SSRF-safe launch readiness preflight",
          security: [],
          parameters: [{ name: "url", in: "query", required: true, schema: { type: "string" } }],
          responses: { 200: { description: "Launch readiness report & directory matches" } },
        },
      },
      "/api/launch-audit": {
        get: {
          operationId: "launchAuditPaid",
          summary: "Full launch readiness audit + directory plan + llms.txt assets ($0.01 Base USDC via x402)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: PRICING.launchAuditUsd, currency: "USD" },
          },
          parameters: [{ name: "url", in: "query", required: true, schema: { type: "string" } }],
          responses: {
            200: { description: "Full launch audit & submission plan" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/verify-tx": {
        post: {
          operationId: "verifyKitOrder",
          summary: "Verify 5-chain USDC/USDT txHash ($29 Kit) and issue download token",
          security: [],
          responses: { 200: { description: "Order verified and download token issued" } },
        },
      },
    },
  };
}

export function buildMcpDiscovery(baseUrl) {
  return {
    mcpVersion: "2024-11-05",
    name: SERVICE_NAME,
    serverId: SERVICE_ID,
    version: SERVICE_VERSION,
    transport: "streamable-http",
    endpoint: `${baseUrl}/mcp`,
    openapi: `${baseUrl}/openapi.json`,
    x402: `${baseUrl}/.well-known/x402.json`,
    tools: [
      "list_launch_directories",
      "audit_launch_readiness",
      "inspect_distribution_kit",
      "launch_audit_paid",
    ],
  };
}

export function buildLlmsTxt(baseUrl) {
  const guideLines = GUIDE_SLUGS.map((g) => `- ${g.title}: ${baseUrl}/directories/${g.slug}`);
  return `# ${SERVICE_NAME}

> 36+ audited AI, SaaS, MCP & x402 launch directories with paywall trap filters and 12-point launch readiness preflight.

## Free Endpoints & Tools
- Launch Readiness Audit: ${baseUrl}/api/scan?url=https://saasstack.psyverse.fun
- Audited Directory Filter: ${baseUrl}/api/directories?category=all&maxCostUsd=0
- Remote MCP Endpoint (Streamable HTTP): ${baseUrl}/mcp
- Shareable Report: ${baseUrl}/report?url=https://saasstack.psyverse.fun
- README SVG Badge: ${baseUrl}/badge.svg?url=https://saasstack.psyverse.fun

## Paid Endpoints (x402 Base USDC)
- Deep Launch Audit + Plan ($0.01 USDC): ${baseUrl}/api/launch-audit?url=https://saasstack.psyverse.fun
- OpenAPI Spec: ${baseUrl}/openapi.json
- x402 Discovery: ${baseUrl}/.well-known/x402.json

## Distribution Kit ($29 Digital Product)
- Instant 5-chain USDC/USDT Checkout: ${baseUrl}/#checkout
- All-15-Kit Bundle ($59 vs $365): https://sovereign-ai.psyverse.fun

## Programmatic Directory Guides
${guideLines.join("\n")}
`;
}

export function buildRobotsTxt(baseUrl) {
  return `User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

Sitemap: ${baseUrl}/sitemap.xml
`;
}

export function buildSitemapXml(baseUrl) {
  const urls = ["/", ...GUIDE_SLUGS.map((g) => `/directories/${g.slug}`)];
  const entries = urls
    .map(
      (u) => `  <url>
    <loc>${baseUrl}${u}</loc>
    <changefreq>weekly</changefreq>
    <priority>${u === "/" ? "1.0" : "0.8"}</priority>
  </url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}
