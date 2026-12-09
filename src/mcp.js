/**
 * Streamable HTTP & stdio MCP Server for LaunchAtlas x402.
 */

import { assertSafePublicUrl, auditLaunchReadiness } from "./analyzer.js";
import { PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import { filterDirectories, getDirectorySummary } from "./directories.js";
import { getKitManifest } from "./txVerifier.js";
import { buildPaymentRequiredBody, encodeBase64Json, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "list_launch_directories",
    description:
      "Filter 36+ audited AI, SaaS, MCP, x402 & Developer launch directories by category and max cost, surfacing DoFollow status, submission APIs, and paid-trap warnings.",
    annotations: {
      title: "List Audited Launch Directories",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        category: {
          type: "string",
          enum: ["all", "ai", "saas", "mcp", "x402", "dev"],
          description: "Directory category filter",
        },
        maxCostUsd: { type: "number", description: "Maximum submission cost in USD (use 0 for free only)" },
        includeTraps: { type: "boolean", description: "Include audited paid/locked trap warnings (default true)" },
      },
    },
  },
  {
    name: "audit_launch_readiness",
    description:
      "Run a free live 12-point launch readiness preflight on any public product URL: GET/HEAD 200 status, 1200x630 og:image, JSON-LD, robots.txt AI crawlers, sitemap HEAD 200, llms.txt & eligible directories.",
    annotations: {
      title: "Free 12-Point Launch Readiness Preflight",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        url: { type: "string", format: "uri", description: "Public HTTPS URL of the product to audit" },
        sample: { type: "boolean", description: "Return deterministic offline sample (default false)" },
      },
      required: ["url"],
    },
  },
  {
    name: "inspect_distribution_kit",
    description:
      "Inspect the exact file manifest, line counts, and 5-chain USDC/USDT purchase details for the $29 LaunchAtlas Distribution & Directory Kit ZIP.",
    annotations: {
      title: "Inspect $29 Distribution Kit Manifest",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: "launch_audit_paid",
    description:
      "Paid deep launch readiness audit + directory submission plan + generated llms.txt & Show HN assets via Base USDC x402 ($0.01 per call).",
    annotations: {
      title: "Deep Launch Audit & Directory Plan (x402 Paid)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        url: { type: "string", format: "uri", description: "Public HTTPS URL of the product to audit" },
      },
      required: ["url"],
    },
  },
];

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message, data = undefined) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  return { jsonrpc: "2.0", id: id ?? null, error };
}

export async function handleMcpRequest({ body, headers = {}, baseUrl }, deps = {}) {
  if (!body || typeof body !== "object") {
    return { status: 400, body: jsonRpcError(null, -32600, "Invalid JSON-RPC request") };
  }

  const { id, method, params = {} } = body;

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return { status: 204, body: null };
  }

  if (method === "initialize") {
    return {
      status: 200,
      body: jsonRpcResult(id, {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: SERVICE_NAME, version: SERVICE_VERSION },
      }),
    };
  }

  if (method === "ping") {
    return { status: 200, body: jsonRpcResult(id, {}) };
  }

  if (method === "tools/list") {
    return { status: 200, body: jsonRpcResult(id, { tools: TOOL_LIST }) };
  }

  if (method !== "tools/call") {
    return { status: 404, body: jsonRpcError(id, -32601, `Unknown MCP method: ${method}`) };
  }

  const toolName = params?.name;
  const args = params?.arguments || {};

  try {
    if (toolName === "list_launch_directories") {
      const directories = filterDirectories({
        category: args.category || "all",
        maxCostUsd: args.maxCostUsd ?? null,
        includeTraps: args.includeTraps !== false,
      });
      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify({ summary: getDirectorySummary(), count: directories.length, directories }, null, 2) }],
        }),
      };
    }

    if (toolName === "audit_launch_readiness") {
      const report = await auditLaunchReadiness(args.url, { sample: Boolean(args.sample), fetcher: deps.fetcher });
      return {
        status: 200,
        body: jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(report, null, 2) }] }),
      };
    }

    if (toolName === "inspect_distribution_kit") {
      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify(getKitManifest(), null, 2) }],
        }),
      };
    }

    if (toolName === "launch_audit_paid") {
      const resourceUrl = `${baseUrl}/api/launch-audit`;
      const description = "Full 12-point launch readiness preflight + eligible 36+ directory plan ($0.01 Base USDC)";
      const hasSig = Boolean(extractPaymentHeader(headers));
      if (!hasSig) {
        const payBody = buildPaymentRequiredBody({
          amountAtomic: PRICING.launchAuditAtomic,
          resourceUrl,
          description,
        });
        return {
          status: 402,
          headers: { "PAYMENT-REQUIRED": encodeBase64Json(payBody) },
          body: jsonRpcError(id, 402, "Payment Required ($0.01 Base USDC via x402)", payBody),
        };
      }

      const settled = await verifyAndSettleX402({
        headers,
        amountAtomic: PRICING.launchAuditAtomic,
        resourceUrl,
        description,
        preVerifyFn: async () => assertSafePublicUrl(args.url),
        fetchFn: deps.fetchFn,
      });
      if (!settled.ok) {
        const payBody = buildPaymentRequiredBody({
          amountAtomic: PRICING.launchAuditAtomic,
          resourceUrl,
          description,
        });
        return {
          status: 402,
          headers: { "PAYMENT-REQUIRED": encodeBase64Json(payBody) },
          body: jsonRpcError(id, 402, settled.reason, payBody),
        };
      }

      const report = await auditLaunchReadiness(args.url, { fetcher: deps.fetcher });
      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify({ service: SERVICE_ID, settlement: settled.settlement, report }, null, 2) }],
        }),
      };
    }

    return { status: 404, body: jsonRpcError(id, -32602, `Unknown tool: ${toolName}`) };
  } catch (err) {
    return {
      status: 200,
      body: jsonRpcResult(id, {
        isError: true,
        content: [{ type: "text", text: JSON.stringify({ error: err.message }) }],
      }),
    };
  }
}
