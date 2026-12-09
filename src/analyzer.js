/**
 * SSRF-Safe Live 12-Point Launch Readiness Preflight & Directory Matcher.
 */

import dns from "node:dns/promises";
import net from "node:net";
import { DIRECTORIES } from "./directories.js";

function isPrivateIp(ip) {
  const clean = String(ip || "").replace(/^\[|\]$/g, "").toLowerCase();
  if (!clean) return true;
  if (clean.startsWith("::ffff:")) return isPrivateIp(clean.slice(7));
  const v = net.isIP(clean);
  if (v === 4) {
    const parts = clean.split(".").map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (v === 6) {
    if (clean === "::1" || clean === "::") return true;
    if (clean.startsWith("fe80:") || clean.startsWith("fc") || clean.startsWith("fd")) return true;
    return false;
  }
  return true;
}

export async function assertSafePublicUrl(rawUrl) {
  let u;
  try {
    u = new URL(String(rawUrl || "").trim());
  } catch {
    throw new Error("Invalid URL format");
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") {
    throw new Error("Only http:// or https:// public URLs are allowed");
  }
  if (u.username || u.password) {
    throw new Error("Credentials in URL are not allowed");
  }
  const host = u.hostname.toLowerCase();
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    throw new Error("Private or internal hostnames are blocked (SSRF protection)");
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("Private IP addresses are blocked (SSRF protection)");
  } else {
    const records = await dns.lookup(host, { all: true }).catch(() => []);
    if (!records.length) throw new Error(`DNS resolution failed for ${host}`);
    for (const r of records) {
      if (isPrivateIp(r.address)) {
        throw new Error("Target resolves to private IP space (SSRF protection)");
      }
    }
  }
  return u;
}

async function safeFetch(url, { method = "GET", timeoutMs = 6500 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method,
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "LaunchAtlas-Preflight/1.0 (+https://launchatlas.psyverse.fun)" },
    });
    const text = method === "HEAD" ? "" : await res.text().catch(() => "");
    return { ok: res.ok, status: res.status, headers: res.headers, text, ms: Date.now() - started, url: res.url || url };
  } catch (err) {
    return { ok: false, status: 0, headers: new Headers(), text: "", ms: Date.now() - started, error: err.message };
  } finally {
    clearTimeout(timer);
  }
}

function extractMeta(html) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, " ").trim() : "";

  const metaDesc =
    (html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i) ||
      [])[1] || "";

  const ogImage =
    (html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']*)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+property=["']og:image["']/i) ||
      [])[1] || "";

  const canonical =
    (html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i) ||
      html.match(/<link[^>]+href=["']([^"']*)["'][^>]+rel=["']canonical["']/i) ||
      [])[1] || "";

  const hasJsonLd = /<script[^>]+type=["']application\/ld\+json["']/i.test(html);
  const hasFavicon = /<link[^>]+rel=["'][^"']*icon[^"']*["']/i.test(html);
  const hasGithub = /https?:\/\/github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+/i.test(html);
  const hasPricingSignal = /(pricing|\$\d+|usdc|stripe|paddle|lemonsqueezy|checkout|x402|402)/i.test(html);
  const hasTrustLinks = /(privacy|terms|mailto:|contact|security)/i.test(html);

  return { title, metaDesc, ogImage, canonical, hasJsonLd, hasFavicon, hasGithub, hasPricingSignal, hasTrustLinks };
}

export function buildSampleLaunchAudit(rawUrl = "https://saasstack.psyverse.fun") {
  return {
    mode: "calibration_sample",
    targetUrl: rawUrl,
    origin: new URL(rawUrl).origin,
    score: 94,
    grade: "A",
    verdict: "DIRECTORY_READY",
    summary: {
      passed: 11,
      total: 12,
      latencyMs: 142,
      headStatus: 200,
      aiCrawlersAllowed: true,
    },
    checks: [
      { id: "get_root", label: "HTTPS GET / returns 200", ok: true, detail: "HTTP 200 (142ms)" },
      { id: "head_root", label: "HTTP HEAD / returns 200 (Awesome-list bot check)", ok: true, detail: "HTTP 200" },
      { id: "title_desc", label: "Title (25-70c) & Meta Description (65-165c)", ok: true, detail: "Title 54c, Desc 144c" },
      { id: "og_image", label: "Live og:image (HTTP 200) for Product Hunt / X cards", ok: true, detail: "https://saasstack.psyverse.fun/og.png (200)" },
      { id: "canonical_jsonld", label: "Canonical URL + Schema.org JSON-LD", ok: true, detail: "Canonical + JSON-LD present" },
      { id: "robots_ai", label: "robots.txt allows GPTBot / ClaudeBot / PerplexityBot", ok: true, detail: "HTTP 200, no AI blocks" },
      { id: "sitemap_head", label: "sitemap.xml GET & HEAD return 200", ok: true, detail: "GET 200 / HEAD 200" },
      { id: "llms_txt", label: "/llms.txt agent summary present", ok: true, detail: "HTTP 200" },
      { id: "machine_specs", label: "Machine specs (/openapi.json, x402.json, or mcp.json)", ok: true, detail: "3 specs live" },
      { id: "pricing_signal", label: "Clear pricing / checkout / x402 payment signal", ok: true, detail: "Detected pricing & USDC checkout" },
      { id: "github_trust", label: "GitHub / Trust / Contact links", ok: true, detail: "GitHub + contact links present" },
      { id: "favicon", label: "Favicon link or /icon.svg", ok: false, detail: "Calibration warning example" },
    ],
    blockedBy: [],
    recommendedDirectories: DIRECTORIES.filter((d) => d.tier === "S" && d.costUsd === 0).slice(0, 10),
    trapsToAvoid: DIRECTORIES.filter((d) => d.tier === "TRAP"),
    generatedAssets: buildGeneratedAssets(new URL(rawUrl).origin, "SaaSStack Radar", "16-vendor cloud TCO and billing-cliff calculator."),
  };
}

export function buildGeneratedAssets(origin, title = "Your Product", description = "Short one-line description of what your product solves.") {
  const cleanTitle = title || origin.replace(/^https?:\/\//, "");
  return {
    llmsTxt: `# ${cleanTitle}\n\n> ${description}\n\n## Core URLs\n- Homepage: ${origin}/\n- Sitemap: ${origin}/sitemap.xml\n- OpenAPI: ${origin}/openapi.json\n`,
    robotsTxt: `User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
    showHnPitch: `Show HN: ${cleanTitle} – ${description.slice(0, 72)}\n\nLive demo (no signup): ${origin}\n`,
  };
}

export async function auditLaunchReadiness(rawUrl, { sample = false, fetcher = safeFetch } = {}) {
  if (sample) return buildSampleLaunchAudit(rawUrl || "https://saasstack.psyverse.fun");

  const parsed = await assertSafePublicUrl(rawUrl);
  const origin = parsed.origin;

  const [getRes, headRes, robotsRes, sitemapGet, sitemapHead, llmsRes, openApiRes, x402Res, mcpRes] =
    await Promise.all([
      fetcher(parsed.toString(), { method: "GET" }),
      fetcher(parsed.toString(), { method: "HEAD" }),
      fetcher(`${origin}/robots.txt`, { method: "GET" }),
      fetcher(`${origin}/sitemap.xml`, { method: "GET" }),
      fetcher(`${origin}/sitemap.xml`, { method: "HEAD" }),
      fetcher(`${origin}/llms.txt`, { method: "GET" }),
      fetcher(`${origin}/openapi.json`, { method: "GET" }),
      fetcher(`${origin}/.well-known/x402.json`, { method: "GET" }),
      fetcher(`${origin}/.well-known/mcp.json`, { method: "GET" }),
    ]);

  const meta = extractMeta(getRes.text || "");
  let ogStatus = 0;
  if (meta.ogImage) {
    try {
      const ogUrl = new URL(meta.ogImage, origin);
      await assertSafePublicUrl(ogUrl.toString());
      const ogRes = await fetcher(ogUrl.toString(), { method: "HEAD" });
      ogStatus = ogRes.status;
      if (ogStatus === 405 || ogStatus === 403 || ogStatus === 0) {
        const ogGet = await fetcher(ogUrl.toString(), { method: "GET" });
        ogStatus = ogGet.status;
      }
    } catch {
      ogStatus = 0;
    }
  }

  const robotsTxt = (robotsRes.text || "").toLowerCase();
  const blocksAi =
    /user-agent:\s*(gptbot|claudebot|perplexitybot|oai-searchbot)[\s\S]{0,120}disallow:\s*\/\s*$/im.test(robotsTxt);

  const specsCount = [openApiRes.ok, x402Res.ok, mcpRes.ok].filter(Boolean).length;

  const checks = [
    {
      id: "get_root",
      label: "HTTPS GET / returns 200",
      ok: parsed.protocol === "https:" && getRes.ok,
      weight: 12,
      detail: getRes.ok ? `HTTP ${getRes.status} (${getRes.ms}ms)` : `HTTP ${getRes.status} ${getRes.error || ""}`.trim(),
      fix: "Ensure root URL responds HTTP 200 over HTTPS.",
    },
    {
      id: "head_root",
      label: "HTTP HEAD / returns 200 (Directory & PR bot requirement)",
      ok: headRes.ok,
      weight: 10,
      detail: `HEAD / -> HTTP ${headRes.status}`,
      fix: "Handle HEAD requests with status 200 instead of 404/405 so automated PR bots pass.",
    },
    {
      id: "title_desc",
      label: "Title (25-70 chars) & Meta Description (65-165 chars)",
      ok: meta.title.length >= 20 && meta.title.length <= 78 && meta.metaDesc.length >= 60 && meta.metaDesc.length <= 170,
      weight: 10,
      detail: `Title ${meta.title.length}c, Description ${meta.metaDesc.length}c`,
      fix: "Keep <title> 25-70 chars and <meta name='description'> 65-165 chars.",
    },
    {
      id: "og_image",
      label: "Live og:image returning HTTP 200 (1200x630 launch card)",
      ok: Boolean(meta.ogImage) && ogStatus >= 200 && ogStatus < 300,
      weight: 10,
      detail: meta.ogImage ? `${meta.ogImage} (HTTP ${ogStatus})` : "Missing og:image",
      fix: "Add <meta property='og:image' content='.../og.png'> serving a 1200x630 PNG with HTTP 200.",
    },
    {
      id: "canonical_jsonld",
      label: "Canonical link + Schema.org JSON-LD",
      ok: Boolean(meta.canonical) && meta.hasJsonLd,
      weight: 8,
      detail: `canonical=${Boolean(meta.canonical)}, jsonLd=${meta.hasJsonLd}`,
      fix: "Add <link rel='canonical'> and <script type='application/ld+json'> SoftwareApplication schema.",
    },
    {
      id: "robots_ai",
      label: "robots.txt present & allows GPTBot/ClaudeBot/PerplexityBot",
      ok: robotsRes.ok && !blocksAi,
      weight: 8,
      detail: robotsRes.ok ? (blocksAi ? "Blocks AI bots" : "HTTP 200, AI crawlers allowed") : `HTTP ${robotsRes.status}`,
      fix: "Publish /robots.txt allowing GPTBot, ClaudeBot, and PerplexityBot.",
    },
    {
      id: "sitemap_head",
      label: "sitemap.xml GET & HEAD return 200",
      ok: sitemapGet.ok && sitemapHead.ok,
      weight: 8,
      detail: `GET ${sitemapGet.status} / HEAD ${sitemapHead.status}`,
      fix: "Serve valid XML at /sitemap.xml for both GET and HEAD requests.",
    },
    {
      id: "llms_txt",
      label: "/llms.txt present for AI search & agent discovery",
      ok: llmsRes.ok && (llmsRes.text || "").trim().length > 20,
      weight: 8,
      detail: llmsRes.ok ? `HTTP 200 (${(llmsRes.text || "").length} bytes)` : `HTTP ${llmsRes.status}`,
      fix: "Add /llms.txt summarizing endpoints, pricing, and documentation links.",
    },
    {
      id: "machine_specs",
      label: "Machine-readable specs (/openapi.json, x402.json, or mcp.json)",
      ok: specsCount >= 1,
      weight: 8,
      detail: `openapi=${openApiRes.ok}, x402=${x402Res.ok}, mcp=${mcpRes.ok}`,
      fix: "Publish /openapi.json (and /.well-known/mcp.json or x402.json if offering agent tools).",
    },
    {
      id: "pricing_signal",
      label: "Transparent pricing / checkout / x402 monetization signal",
      ok: meta.hasPricingSignal,
      weight: 8,
      detail: meta.hasPricingSignal ? "Monetization signal found" : "No clear pricing/checkout cue on landing page",
      fix: "Show explicit pricing, free tier, or direct checkout CTA above the fold.",
    },
    {
      id: "github_trust",
      label: "GitHub / Trust / Contact links present",
      ok: meta.hasGithub || meta.hasTrustLinks,
      weight: 5,
      detail: `github=${meta.hasGithub}, trust=${meta.hasTrustLinks}`,
      fix: "Link your GitHub repo or contact/privacy/terms URL from the homepage.",
    },
    {
      id: "favicon",
      label: "Favicon declared",
      ok: meta.hasFavicon,
      weight: 5,
      detail: meta.hasFavicon ? "Favicon link present" : "No <link rel='icon'> found",
      fix: "Include an SVG or PNG <link rel='icon'> for directory thumbnails.",
    },
  ];

  const score = checks.reduce((acc, c) => acc + (c.ok ? c.weight : 0), 0);
  const grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 55 ? "C" : "D";
  const verdict = score >= 85 ? "DIRECTORY_READY" : score >= 60 ? "NEEDS_ASSETS" : "BLOCKED_MISSING_BASICS";

  const signalFlags = {
    mcp: mcpRes.ok,
    x402: x402Res.ok,
    openapi: openApiRes.ok,
    llms: llmsRes.ok,
    head200: headRes.ok,
    ogImage: Boolean(meta.ogImage) && ogStatus >= 200 && ogStatus < 300,
    titleDesc: checks[2].ok,
    canonical: Boolean(meta.canonical),
    pricing: meta.hasPricingSignal,
    github: meta.hasGithub,
    trustLinks: meta.hasTrustLinks,
  };

  const eligibleDirectories = DIRECTORIES.filter((d) => {
    if (d.tier === "TRAP") return false;
    return d.requires.every((reqKey) => signalFlags[reqKey]);
  }).map((d) => ({
    id: d.id,
    name: d.name,
    category: d.category,
    costUsd: d.costUsd,
    submissionMethod: d.submissionMethod,
    estimatedDr: d.estimatedDr,
    submitUrl: d.submitUrl,
  }));

  return {
    mode: "live_preflight",
    targetUrl: parsed.toString(),
    origin,
    score,
    grade,
    verdict,
    summary: {
      passed: checks.filter((c) => c.ok).length,
      total: checks.length,
      latencyMs: getRes.ms,
      headStatus: headRes.status,
      aiCrawlersAllowed: robotsRes.ok && !blocksAi,
      eligibleFreeDirectoryCount: eligibleDirectories.filter((d) => d.costUsd === 0).length,
    },
    checks: checks.map(({ weight, ...rest }) => rest),
    blockedBy: checks.filter((c) => !c.ok).map((c) => ({ id: c.id, label: c.label, fix: c.fix })),
    eligibleDirectories,
    trapsToAvoid: DIRECTORIES.filter((d) => d.tier === "TRAP").map((d) => ({
      id: d.id,
      name: d.name,
      costUsd: d.costUsd,
      trapWarning: d.trapWarning,
    })),
    generatedAssets: buildGeneratedAssets(origin, meta.title, meta.metaDesc),
  };
}
