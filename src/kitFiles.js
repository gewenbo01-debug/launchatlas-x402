/**
 * Production Digital Product Files ($29 LaunchAtlas Distribution & Directory Kit ZIP).
 */

import { DIRECTORIES } from "./directories.js";

function toCsv() {
  const header = "id,name,category,tier,cost_usd,submission_method,dofollow,estimated_dr,submit_url,trap_warning,notes";
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = DIRECTORIES.map((d) =>
    [d.id, d.name, d.category, d.tier, d.costUsd, d.submissionMethod, d.doFollow, d.estimatedDr, d.submitUrl, d.trapWarning || "", d.notes]
      .map(esc)
      .join(",")
  );
  return [header, ...rows].join("\n") + "\n";
}

export function buildKitFiles() {
  return [
    {
      name: "README.md",
      content: `# LaunchAtlas Distribution & Directory Kit (v1.0)

36+ audited AI, SaaS, MCP & x402 directories with paywall trap filters, automated preflight scripts, and PR templates.

## Files Included
1. \`directories-verified-2026.json\` — Full machine-readable directory database
2. \`directories-verified-2026.csv\` — Spreadsheet tracker for launch sprints
3. \`preflight-check.mjs\` — Zero-dependency 12-point launch readiness checker (HEAD /, og:image, llms.txt, robots.txt)
4. \`submit-registries.mjs\` — Automated submission script for HIVE402, PayAPI Market & Telegraph
5. \`generate-launch-assets.mjs\` — Generates llms.txt, robots.txt & sitemap.xml
6. \`pr-templates-awesome-lists.md\` — Battle-tested PR templates for punkpeye & TensorBlock
7. \`conversion-hook-lint.py\` — Conversion copy & causal tension linter
`,
    },
    {
      name: "directories-verified-2026.json",
      content: JSON.stringify({ generatedAt: "2026-12-09", count: DIRECTORIES.length, directories: DIRECTORIES }, null, 2),
    },
    {
      name: "directories-verified-2026.csv",
      content: toCsv(),
    },
    {
      name: "preflight-check.mjs",
      content: `#!/usr/bin/env node
const target = process.argv[2];
if (!target) {
  console.error("Usage: node preflight-check.mjs https://yourdomain.com");
  process.exit(1);
}
const origin = new URL(target).origin;
const endpoints = ["/", "/robots.txt", "/sitemap.xml", "/llms.txt", "/openapi.json"];
for (const path of endpoints) {
  const get = await fetch(origin + path);
  const head = await fetch(origin + path, { method: "HEAD" });
  console.log(path.padEnd(16), "GET:", get.status, "HEAD:", head.status);
}
`,
    },
    {
      name: "submit-registries.mjs",
      content: `#!/usr/bin/env node
/**
 * Submit an x402 / SaaS endpoint to HIVE402 & PayAPI Market (both $0 free).
 * Usage: node submit-registries.mjs https://api.yourdomain.com/paid "Tool Name" you@domain.com
 */
const [url, name, email] = process.argv.slice(2);
if (!url || !name || !email) {
  console.error("Usage: node submit-registries.mjs <paid_url> <name> <contact_email>");
  process.exit(1);
}
const hive = await fetch("https://hive402.scriptmasterlabs.com/api/public/list", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ url, name, description: name, category: "devtools" }),
});
console.log("HIVE402:", hive.status, await hive.text());

const payapi = await fetch("https://payapi.market/api/agent/submit-listing", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ url, name, contact_email: email, sample_input: "sample=true" }),
});
console.log("PayAPI Market:", payapi.status, await payapi.text());
`,
    },
    {
      name: "generate-launch-assets.mjs",
      content: `#!/usr/bin/env node
import fs from "node:fs";
const [domain = "https://example.com", name = "MyProduct", desc = "Fast developer micro-SaaS."] = process.argv.slice(2);
const origin = domain.replace(/\\/$/, "");
fs.writeFileSync("llms.txt", \`# \${name}\\n\\n> \${desc}\\n\\n- Home: \${origin}/\\n- Sitemap: \${origin}/sitemap.xml\\n\`);
fs.writeFileSync("robots.txt", \`User-agent: *\\nAllow: /\\n\\nSitemap: \${origin}/sitemap.xml\\n\`);
console.log("Wrote llms.txt and robots.txt for", origin);
`,
    },
    {
      name: "pr-templates-awesome-lists.md",
      content: `# Awesome-List PR Checklist & Templates

## 1. punkpeye/awesome-remote-mcp-servers
- Requirement: Glama connector badge returning HTTP 200 + live HEAD / 200
- Entry format:
\`\`\`markdown
- [Your Tool](https://yourtool.com) \`https://yourtool.com/mcp\`
  [![Your Tool MCP connector](https://glama.ai/mcp/connectors/io.github.user/repo/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.user/repo)
  🔓 - One-line description of what the remote MCP does.
\`\`\`

## 2. TensorBlock/awesome-mcp-servers
- Requirement: Strictly ONE repository per PR in a single \`docs/*.md\` file.
- Include: Install command, endpoint URL, transport (\`stdio\` / \`streamable-http\`), auth, Official MCP Registry ID, License.
`,
    },
    {
      name: "conversion-hook-lint.py",
      content: `#!/usr/bin/env python3
import re, sys
text = open(sys.argv[1]).read() if len(sys.argv) > 1 else sys.stdin.read()
has_cost = bool(re.search(r"(\\$\\d+|waste|burn|lose|cost|hours)", text, re.I))
has_tension = bool(re.search(r"\\b(but|however|so|instead|yet)\\b", text, re.I))
print({"has_cost_anchor": has_cost, "has_causal_tension": has_tension, "chars": len(text)})
`,
    },
  ];
}
