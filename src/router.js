/**
 * HTTP Router for LaunchAtlas x402 (Vercel Serverless + Node HTTP).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assertSafePublicUrl, auditLaunchReadiness, buildSampleLaunchAudit } from "./analyzer.js";
import { CANONICAL_URL, GUIDE_SLUGS, PRICING, SERVICE_ID, SERVICE_VERSION } from "./config.js";
import { filterDirectories, getDirectorySummary } from "./directories.js";
import {
  buildLlmsTxt,
  buildMcpDiscovery,
  buildOpenApiSpec,
  buildRobotsTxt,
  buildSitemapXml,
  buildX402Discovery,
} from "./discovery.js";
import { handleMcpRequest } from "./mcp.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
import {
  buildZipBuffer,
  getKitManifest,
  verifyOnChainStablecoinOrder,
  verifyOrderToken,
} from "./txVerifier.js";
import {
  buildPaymentRequiredBody,
  encodeBase64Json,
  extractPaymentHeader,
  verifyAndSettleX402,
} from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ICON_PATH = path.resolve(__dirname, "../public/icon.svg");
const OG_IMAGE_PATH = path.resolve(__dirname, "../public/og.png");

function getBaseUrl(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (!host) return CANONICAL_URL;
  const proto =
    req.headers["x-forwarded-proto"] ||
    (String(host).startsWith("127.0.0.1") || String(host).startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS, HEAD",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Mcp-Session-Id",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extra,
  };
}

function send(res, status, contentType, body, extraHeaders = {}, isHead = false) {
  res.writeHead(status, corsHeaders({ "Content-Type": contentType, ...extraHeaders }));
  res.end(isHead ? undefined : body);
}

function sendJson(res, status, data, extraHeaders = {}, isHead = false) {
  send(res, status, "application/json; charset=utf-8", JSON.stringify(data, null, 2), extraHeaders, isHead);
}

function sendHtml(res, status, html, isHead = false) {
  send(res, status, "text/html; charset=utf-8", html, {}, isHead);
}

function sendText(res, status, text, contentType = "text/plain; charset=utf-8", isHead = false) {
  send(res, status, contentType, text, {}, isHead);
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

export async function routeRequest(req, res, deps = {}) {
  const rawMethod = (req.method || "GET").toUpperCase();
  const isHead = rawMethod === "HEAD";
  const method = isHead ? "GET" : rawMethod;

  if (rawMethod === "OPTIONS") {
    return send(res, 204, "text/plain; charset=utf-8", "");
  }

  const baseUrl = getBaseUrl(req);
  const urlObj = new URL(req.url || "/", baseUrl);
  const pathname = urlObj.pathname;
  const query = Object.fromEntries(urlObj.searchParams.entries());

  if (pathname === "/icon.svg" && method === "GET") {
    return sendText(res, 200, fs.readFileSync(ICON_PATH, "utf8"), "image/svg+xml; charset=utf-8", isHead);
  }

  if (pathname === "/og.png" && method === "GET" && fs.existsSync(OG_IMAGE_PATH)) {
    return send(res, 200, "image/png", fs.readFileSync(OG_IMAGE_PATH), {}, isHead);
  }

  if (pathname === "/api/health" && method === "GET") {
    return sendJson(res, 200, { ok: true, service: SERVICE_ID, version: SERVICE_VERSION, canonicalUrl: CANONICAL_URL }, {}, isHead);
  }

  if (pathname === "/api/directories" && method === "GET") {
    const directories = filterDirectories({
      category: query.category || "all",
      maxCostUsd: query.maxCostUsd ?? null,
      includeTraps: query.includeTraps !== "false",
    });
    return sendJson(res, 200, { summary: getDirectorySummary(), count: directories.length, directories }, {}, isHead);
  }

  if (pathname === "/api/kit-manifest" && method === "GET") {
    return sendJson(res, 200, getKitManifest(), {}, isHead);
  }

  if (pathname === "/api/scan" && method === "GET") {
    try {
      const sample = query.sample === "1" || query.sample === "true";
      const target = query.url || (sample ? "https://saasstack.psyverse.fun" : "");
      if (!target) {
        return sendJson(res, 400, { error: "Missing required query parameter ?url=https://..." }, {}, isHead);
      }
      const report = await auditLaunchReadiness(target, { sample, fetcher: deps.fetcher });
      return sendJson(res, 200, report, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/launch-audit" && (method === "GET" || rawMethod === "POST")) {
    const resourceUrl = `${baseUrl}/api/launch-audit`;
    const description = "12-point launch readiness preflight + eligible 36+ directory plan & generated llms.txt ($0.01 Base USDC)";
    const payBody = buildPaymentRequiredBody({
      amountAtomic: PRICING.launchAuditAtomic,
      resourceUrl,
      description,
    });

    if (!extractPaymentHeader(req.headers || {})) {
      return sendJson(
        res,
        402,
        payBody,
        { "PAYMENT-REQUIRED": encodeBase64Json(payBody) },
        isHead
      );
    }

    try {
      const bodyParams = rawMethod === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
      const params = { ...query, ...bodyParams };
      const settled = await verifyAndSettleX402({
        headers: req.headers || {},
        amountAtomic: PRICING.launchAuditAtomic,
        resourceUrl,
        description,
        preVerifyFn: async () => assertSafePublicUrl(params.url),
        fetchFn: deps.fetchFn,
      });

      if (!settled.ok) {
        return sendJson(
          res,
          402,
          { ...payBody, reason: settled.reason },
          { "PAYMENT-REQUIRED": encodeBase64Json(payBody) },
          isHead
        );
      }

      const report = await auditLaunchReadiness(params.url, { fetcher: deps.fetcher });
      const settleB64 = encodeBase64Json(settled.settlement);
      return sendJson(
        res,
        200,
        { service: SERVICE_ID, settlement: settled.settlement, report },
        { "PAYMENT-RESPONSE": settleB64, "X-PAYMENT-RESPONSE": settleB64 },
        isHead
      );
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/verify-tx" && method === "POST") {
    try {
      const body = await readJsonBody(req);
      const result = await verifyOnChainStablecoinOrder({
        txHash: body.txHash,
        chain: body.chain || "base",
        minAmountUsd: PRICING.kitUsd,
        fetchFn: deps.fetchFn,
      });
      return sendJson(res, result.verified ? 200 : 400, result, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { verified: false, error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/download-kit" && method === "GET") {
    const check = verifyOrderToken(query.token);
    if (!check.valid) {
      return sendJson(res, 403, { error: `Invalid or expired download token (${check.reason}).` }, {}, isHead);
    }
    const zip = buildZipBuffer();
    return send(
      res,
      200,
      "application/zip",
      zip,
      { "Content-Disposition": 'attachment; filename="launchatlas-distribution-kit-v1.0.zip"' },
      isHead
    );
  }

  if (pathname === "/mcp" && method === "POST") {
    try {
      const body = await readJsonBody(req);
      const out = await handleMcpRequest({ body, headers: req.headers || {}, baseUrl }, deps);
      if (out.status === 204) {
        return send(res, 204, "text/plain; charset=utf-8", "");
      }
      return sendJson(res, out.status, out.body, out.headers || {}, false);
    } catch (err) {
      return sendJson(res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } });
    }
  }

  if (pathname === "/.well-known/x402.json" && method === "GET") {
    return sendJson(res, 200, buildX402Discovery(baseUrl), {}, isHead);
  }
  if (pathname === "/.well-known/mcp.json" && method === "GET") {
    return sendJson(res, 200, buildMcpDiscovery(baseUrl), {}, isHead);
  }
  if (pathname === "/openapi.json" && method === "GET") {
    return sendJson(res, 200, buildOpenApiSpec(baseUrl), {}, isHead);
  }
  if (pathname === "/llms.txt" && method === "GET") {
    return sendText(res, 200, buildLlmsTxt(baseUrl), "text/plain; charset=utf-8", isHead);
  }
  if (pathname === "/robots.txt" && method === "GET") {
    return sendText(res, 200, buildRobotsTxt(baseUrl), "text/plain; charset=utf-8", isHead);
  }
  if (pathname === "/sitemap.xml" && method === "GET") {
    return sendText(res, 200, buildSitemapXml(baseUrl), "application/xml; charset=utf-8", isHead);
  }

  if (pathname === "/badge.svg" && method === "GET") {
    try {
      const report = query.url
        ? await auditLaunchReadiness(query.url, { fetcher: deps.fetcher })
        : buildSampleLaunchAudit();
      return sendText(res, 200, renderBadgeSvg(report), "image/svg+xml; charset=utf-8", isHead);
    } catch {
      return sendText(res, 200, renderBadgeSvg({ score: 0, grade: "D" }), "image/svg+xml; charset=utf-8", isHead);
    }
  }

  if (pathname === "/report" && method === "GET") {
    try {
      const report = query.url
        ? await auditLaunchReadiness(query.url, { fetcher: deps.fetcher })
        : buildSampleLaunchAudit();
      return sendHtml(res, 200, renderReportPage(report), isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname.startsWith("/directories/") && method === "GET") {
    const slug = pathname.slice("/directories/".length).replace(/\/$/, "");
    const guide = GUIDE_SLUGS.find((g) => g.slug === slug);
    if (!guide) return sendJson(res, 404, { error: "Directory guide not found" }, {}, isHead);
    return sendHtml(res, 200, renderGuidePage(guide), isHead);
  }

  if (pathname === "/" && method === "GET") {
    return sendHtml(res, 200, renderHomePage(), isHead);
  }

  return sendJson(res, 404, { error: "Not found", path: pathname }, {}, isHead);
}
