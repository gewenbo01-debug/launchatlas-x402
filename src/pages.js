/**
 * HTML SSR Pages, Programmatic SEO Directory Guides & Dynamic SVG Badge for LaunchAtlas x402.
 */

import { CANONICAL_URL, GUIDE_SLUGS, HUB_URL, PAYMENT_PORTAL, PAYPAL_URL, PAY_TO_ADDRESS, PRICING, REPO_URL, SERVICE_NAME } from "./config.js";
import { DIRECTORIES, getDirectorySummary } from "./directories.js";
import { getKitManifest } from "./txVerifier.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHead({ title, description, canonicalPath, extraJsonLd = null }) {
  const canonicalUrl = `${CANONICAL_URL}${canonicalPath}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: SERVICE_NAME,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any",
      url: canonicalUrl,
      offers: { "@type": "Offer", price: String(PRICING.kitUsd), priceCurrency: "USD" },
      author: { "@type": "Person", name: "Gewenbo", url: "https://psyverse.fun/" },
    },
    ...(extraJsonLd ? [extraJsonLd] : []),
  ];

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="robots" content="index, follow" />
  <meta name="theme-color" content="#0d1117" />
  <link rel="icon" type="image/svg+xml" href="/icon.svg" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  <script src="https://dashboard.psyverse.fun/tracker.js" defer></script>
  <style>
    :root { --bg: #0b0f17; --card: #121826; --border: #232d42; --text: #e6edf7; --muted: #93a4bf; --accent: #22d3ee; --green: #34d399; --red: #fb7185; --amber: #fbbf24; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 58px 18px 64px; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--text); line-height: 1.55; }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1080px; margin: 0 auto; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 22px; margin-bottom: 18px; }
    .badge { display: inline-block; padding: 3px 9px; border-radius: 999px; font-size: 12px; font-weight: 600; border: 1px solid var(--border); }
    .b-free { color: var(--green); border-color: rgba(52,211,153,.35); background: rgba(52,211,153,.08); }
    .b-trap { color: var(--red); border-color: rgba(251,113,133,.35); background: rgba(251,113,133,.08); }
    .b-tier { color: var(--amber); border-color: rgba(251,191,36,.35); background: rgba(251,191,36,.08); }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
    .btn { display: inline-block; background: var(--accent); color: #05131a; font-weight: 700; padding: 10px 16px; border-radius: 10px; border: 0; cursor: pointer; font-size: 14px; }
    .btn-ghost { background: transparent; color: var(--text); border: 1px solid var(--border); }
    input, select { width: 100%; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--border); background: #090d14; color: var(--text); font-size: 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--border); vertical-align: top; }
    th { color: var(--muted); font-weight: 600; }
    pre { background: #070a10; border: 1px solid var(--border); border-radius: 10px; padding: 12px; overflow-x: auto; font-size: 12px; }
    h1 { font-size: 32px; line-height: 1.2; margin: 10px 0 12px; }
    h2 { font-size: 21px; margin: 0 0 12px; }
    .muted { color: var(--muted); }
  </style>
</head>`;
}

function footerHtml() {
  return `<footer class="card" style="margin-top:28px;font-size:13px;">
  <div style="display:flex;flex-wrap:wrap;gap:14px;justify-content:space-between;align-items:center;">
    <div>
      <strong>${SERVICE_NAME}</strong> · Part of <a href="${HUB_URL}">Sovereign AI Hub ($59 All-15-Kit Bundle)</a> ·
      <a href="${REPO_URL}">GitHub</a> · <a href="${PAYMENT_PORTAL}">Sovereign Payment</a>
    </div>
    <div>
      <a href="https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/launchatlas-x402">
        <img src="https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/launchatlas-x402/badges/score.svg" alt="LaunchAtlas x402 MCP connector" height="22" />
      </a>
    </div>
  </div>
</footer>`;
}

export function renderHomePage() {
  const summary = getDirectorySummary();
  const manifest = getKitManifest();
  const rowsHtml = DIRECTORIES.map(
    (d) => `<tr data-cat="${esc(d.category)}" data-cost="${d.costUsd}">
      <td><strong><a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.name)}</a></strong><br><span class="muted">${esc(d.notes)}</span>${
      d.trapWarning ? `<div style="color:var(--red);margin-top:4px;font-size:12px;">⚠ ${esc(d.trapWarning)}</div>` : ""
    }</td>
      <td><span class="badge ${d.tier === "TRAP" ? "b-trap" : "b-tier"}">${esc(d.tier)}</span></td>
      <td>${d.costUsd === 0 ? '<span class="badge b-free">$0 Free</span>' : `$${d.costUsd}`}</td>
      <td>${esc(d.submissionMethod)}</td>
      <td>DR ${d.estimatedDr} · ${d.doFollow ? "DoFollow" : "NoFollow"}</td>
      <td><a href="${esc(d.submitUrl)}" target="_blank" rel="noopener">Submit →</a></td>
    </tr>`
  ).join("\n");

  const guideLinks = GUIDE_SLUGS.map(
    (g) => `<li><a href="/directories/${esc(g.slug)}">${esc(g.title)}</a> — <span class="muted">${esc(g.summary)}</span></li>`
  ).join("\n");

  return `${layoutHead({
    title: "LaunchAtlas x402 — 36+ Audited AI, SaaS & MCP Launch Directories + Preflight Scanner",
    description:
      "Stop burning $300-$1,500 on dead paid directories. Audit your launch URL across 12 directory-bot checks free and filter 36+ verified AI, SaaS, MCP & x402 registries.",
    canonicalPath: "/",
  })}
<body>
<div class="wrap">
  <section class="card">
    <span class="badge b-free">Audited Across 17 Live Launches · ${summary.freeVerifiedCount} Free Channels · ${summary.trapCount} Paid Traps Flagged</span>
    <h1>Stop Burning $300–$1,500 on Dead Paid Directories and Rejected PRs</h1>
    <p>
      In our first 17 product launches, 62% of paid AI directories charged $99–$497 for nofollow pages with almost zero buyer clicks, while automated GitHub directory bots silently rejected live sites over missing <code>HEAD /</code> 200 status or broken <code>og:image</code> cards.
      <strong>After 48 hours auditing 36+ live AI, SaaS, MCP, and x402 directories</strong>, we built a deterministic 12-point launch preflight scanner and transparent directory radar—<strong>but</strong> most founders still ship blind and waste weeks guessing why traffic never arrives, <strong>so</strong> you can scan any URL free below or grab the $29 Distribution Kit to submit everywhere cleanly in one afternoon.
    </p>
    <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;">
      <a class="btn" href="#preflight">Run Free 12-Point Launch Preflight</a>
      <a class="btn btn-ghost" href="#checkout">Get $29 Distribution Kit (${manifest.totalFiles} Files)</a>
      <a class="btn btn-ghost" href="${HUB_URL}">$59 All-15-Kit Bundle (Save $306)</a>
    </div>
  </section>

  <section id="preflight" class="card">
    <h2>1. Free Live Launch Readiness Preflight (12 Directory-Bot Checks)</h2>
    <p class="muted">Tests live <code>GET /</code>, <code>HEAD /</code>, 1200×630 <code>og:image</code>, <code>robots.txt</code> AI crawlers (GPTBot/ClaudeBot), <code>sitemap.xml HEAD</code>, <code>/llms.txt</code>, and OpenAPI/MCP/x402 specs with SSRF protection.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;">
      <div style="flex:1;min-width:240px;"><input id="scanUrl" type="url" value="https://saasstack.psyverse.fun" placeholder="https://yourproduct.com" /></div>
      <button class="btn" onclick="runPreflight()">Scan Launch Readiness Free</button>
      <button class="btn btn-ghost" onclick="runPreflight(true)">Load Sample Audit</button>
    </div>
    <div id="scanOut" style="margin-top:14px;"></div>
  </section>

  <section id="directories" class="card">
    <h2>2. ${summary.total} Audited Launch Directories & Paid-Trap Warnings</h2>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
      <select id="catFilter" style="max-width:200px;" onchange="filterRows()">
        <option value="all">All Categories (${summary.total})</option>
        <option value="mcp">MCP & Agent Registries</option>
        <option value="x402">x402 Marketplaces</option>
        <option value="saas">Indie & SaaS Launchpads</option>
        <option value="ai">AI Tool Directories</option>
        <option value="dev">Developer & Distribution APIs</option>
      </select>
      <select id="costFilter" style="max-width:200px;" onchange="filterRows()">
        <option value="all">Free + Paid</option>
        <option value="0">$0 Free Only (${summary.freeVerifiedCount})</option>
      </select>
    </div>
    <div style="overflow-x:auto;">
      <table>
        <thead><tr><th>Directory</th><th>Tier</th><th>Cost</th><th>Method</th><th>SEO</th><th>Action</th></tr></thead>
        <tbody id="dirRows">${rowsHtml}</tbody>
      </table>
    </div>
  </section>

  <section id="checkout" class="card">
    <h2>3. Instant Checkout: $29 Distribution Kit (${manifest.totalFiles} Files · ${manifest.totalLines} Lines)</h2>
    <div class="grid">
      <div>
        <p>Includes the full 36+ directory JSON & CSV database, zero-dependency <code>preflight-check.mjs</code>, automated HIVE402/PayAPI/Telegraph <code>submit-registries.mjs</code>, <code>llms.txt</code> generator, passing PR templates, and conversion hook linter.</p>
        <p><strong>5-Chain USDC/USDT Wallet:</strong> <code>${PAY_TO_ADDRESS}</code> (<code>gewenbo.eth</code>)<br/>
        <strong>Chains:</strong> Base USDC · Arbitrum · Polygon · Ethereum · Optimism<br/>
        <strong>Card / PayPal ($29):</strong> <a href="${PAYPAL_URL}" target="_blank">paypal.me/gewenbo888/29</a> · <a href="${PAYMENT_PORTAL}" target="_blank">WeChat / Alipay</a></p>
      </div>
      <div>
        <label class="muted">Chain</label>
        <select id="txChain" style="margin-bottom:8px;">
          <option value="base">Base (USDC)</option>
          <option value="arbitrum">Arbitrum (USDC/USDT)</option>
          <option value="polygon">Polygon (USDC/USDT)</option>
          <option value="ethereum">Ethereum (USDC/USDT)</option>
          <option value="optimism">Optimism (USDC/USDT)</option>
        </select>
        <label class="muted">Transaction Hash (0x...)</label>
        <input id="txHash" placeholder="0x..." style="margin-bottom:8px;" />
        <button class="btn" onclick="verifyTx()">Verify On-Chain & Download ZIP</button>
        <div id="txOut" style="margin-top:8px;"></div>
      </div>
    </div>
  </section>

  <section class="card">
    <h2>4. Machine & Programmatic SEO Endpoints</h2>
    <p class="muted">Paid x402 endpoint: <code>GET /api/launch-audit?url=...</code> ($${PRICING.launchAuditUsd} Base USDC) · MCP Streamable HTTP: <code>POST /mcp</code> · CLI: <code>npx -y github:gewenbo01-debug/launchatlas-x402 --stdio</code></p>
    <ul>${guideLinks}</ul>
  </section>

  ${footerHtml()}
</div>
<script>
function filterRows() {
  const cat = document.getElementById("catFilter").value;
  const cost = document.getElementById("costFilter").value;
  for (const tr of document.querySelectorAll("#dirRows tr")) {
    const okCat = cat === "all" || tr.dataset.cat === cat;
    const okCost = cost === "all" || Number(tr.dataset.cost) === 0;
    tr.style.display = okCat && okCost ? "" : "none";
  }
}
async function runPreflight(sample = false) {
  const out = document.getElementById("scanOut");
  const u = document.getElementById("scanUrl").value.trim();
  out.innerHTML = "<p class='muted'>Running 12 live HTTP/HEAD/SEO/AI-crawler checks...</p>";
  const res = await fetch("/api/scan?url=" + encodeURIComponent(u) + (sample ? "&sample=1" : ""));
  const d = await res.json();
  if (!res.ok) { out.innerHTML = "<p style='color:var(--red)'>" + (d.error || "Scan failed") + "</p>"; return; }
  const checks = (d.checks || []).map(c => "<li>" + (c.ok ? "✅" : "❌") + " <strong>" + c.label + "</strong> — " + c.detail + "</li>").join("");
  out.innerHTML = "<div style='padding:12px;border:1px solid var(--border);border-radius:10px;'>" +
    "<strong>Score: " + d.score + "/100 (" + d.grade + ") · " + d.verdict + "</strong> · " +
    "<a href='/report?url=" + encodeURIComponent(d.targetUrl) + "'>Shareable Report →</a> · " +
    "<a href='/badge.svg?url=" + encodeURIComponent(d.targetUrl) + "'>README Badge SVG</a>" +
    "<ul>" + checks + "</ul></div>";
}
async function verifyTx() {
  const txHash = document.getElementById("txHash").value.trim();
  const chain = document.getElementById("txChain").value;
  const out = document.getElementById("txOut");
  out.innerHTML = "<span class='muted'>Verifying EVM receipt...</span>";
  const res = await fetch("/api/verify-tx", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ txHash, chain })
  });
  const d = await res.json();
  if (d.verified) {
    out.innerHTML = "<span style='color:var(--green)'>Verified $" + d.amountUsd + " " + d.token + "!</span> <a class='btn' href='" + d.downloadUrl + "'>Download ZIP</a>";
  } else {
    out.innerHTML = "<span style='color:var(--red)'>" + (d.error || "Not verified") + "</span>";
  }
}
</script>
</body></html>`;
}

export function renderGuidePage(guide) {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const faqHtml = guide.faqs
    .map((f) => `<div style="margin-bottom:12px;"><h3>${esc(f.q)}</h3><p class="muted">${esc(f.a)}</p></div>`)
    .join("\n");

  const otherGuides = GUIDE_SLUGS.filter((g) => g.slug !== guide.slug)
    .map((g) => `<li><a href="/directories/${esc(g.slug)}">${esc(g.title)}</a></li>`)
    .join("\n");

  return `${layoutHead({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.summary,
    canonicalPath: `/directories/${guide.slug}`,
    extraJsonLd: faqJsonLd,
  })}
<body>
<div class="wrap">
  <div class="card">
    <a href="/">← Back to LaunchAtlas Radar</a>
    <h1>${esc(guide.h1)}</h1>
    <p>${esc(guide.summary)}</p>
    <p><a class="btn" href="/#preflight">Run Free 12-Point Launch Preflight</a></p>
  </div>
  <div class="card">
    <h2>Frequently Asked Questions</h2>
    ${faqHtml}
  </div>
  <div class="card">
    <h2>More Audited Launch Guides</h2>
    <ul>${otherGuides}</ul>
  </div>
  ${footerHtml()}
</div>
</body></html>`;
}

export function renderReportPage(report) {
  const checks = (report.checks || [])
    .map((c) => `<li>${c.ok ? "✅" : "❌"} <strong>${esc(c.label)}</strong> — <span class="muted">${esc(c.detail)}</span></li>`)
    .join("\n");
  const eligible = (report.eligibleDirectories || [])
    .slice(0, 12)
    .map((d) => `<li><a href="${esc(d.submitUrl)}" target="_blank">${esc(d.name)}</a> (${d.costUsd === 0 ? "$0 Free" : `$${d.costUsd}`}, DR ${d.estimatedDr})</li>`)
    .join("\n");

  return `${layoutHead({
    title: `Launch Readiness Report (${report.score}/100 ${report.grade}) | ${SERVICE_NAME}`,
    description: `12-point launch preflight report for ${report.targetUrl}: Score ${report.score}/100 (${report.grade}).`,
    canonicalPath: `/report?url=${encodeURIComponent(report.targetUrl)}`,
  })}
<body>
<div class="wrap">
  <div class="card">
    <a href="/">← Back to LaunchAtlas Radar</a>
    <h1>Launch Readiness: ${report.score}/100 (${esc(report.grade)})</h1>
    <p>Target: <strong>${esc(report.targetUrl)}</strong> · Verdict: <code>${esc(report.verdict)}</code></p>
    <p>README Badge Markdown:</p>
    <pre>[![LaunchAtlas Readiness](${CANONICAL_URL}/badge.svg?url=${esc(encodeURIComponent(report.targetUrl))})](${CANONICAL_URL}/report?url=${esc(encodeURIComponent(report.targetUrl))})</pre>
    <ul>${checks}</ul>
  </div>
  <div class="card">
    <h2>Matched Free & Eligible Directories (${(report.eligibleDirectories || []).length})</h2>
    <ul>${eligible || "<li>Fix failing checks above to unlock directory auto-submissions.</li>"}</ul>
  </div>
  ${footerHtml()}
</div>
</body></html>`;
}

export function renderBadgeSvg({ score = 94, grade = "A" }) {
  const color = score >= 85 ? "#10b981" : score >= 65 ? "#f59e0b" : "#ef4444";
  const label = `LaunchAtlas ${score}/100 (${grade})`;
  const rightW = Math.max(96, label.length * 6.8 + 14);
  const totalW = 92 + rightW;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="20" role="img" aria-label="LaunchAtlas: ${score}/100 (${grade})">
  <rect width="92" height="20" rx="3" fill="#0f172a"/>
  <rect x="92" width="${rightW}" height="20" rx="3" fill="${color}"/>
  <text x="46" y="14" fill="#fff" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">LaunchAtlas</text>
  <text x="${92 + rightW / 2}" y="14" fill="#fff" font-family="Verdana,sans-serif" font-size="11" font-weight="bold" text-anchor="middle">${score}/100 (${grade})</text>
</svg>`;
}
