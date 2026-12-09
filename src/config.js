/**
 * Configuration & constants for LaunchAtlas x402.
 */

export const SERVICE_ID = "launchatlas-x402";
export const SERVICE_NAME = "LaunchAtlas x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://launchatlas.psyverse.fun";
export const REPO_URL = "https://github.com/gewenbo01-debug/launchatlas-x402";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/29";

export const LICENSE_SIGNING_SECRET =
  process.env.LAUNCHATLAS_LICENSE_SECRET || "launchatlas-x402-sovereign-distribution-secret-2026";

export const PRICING = {
  launchAuditAtomic: "10000", // $0.01 USDC on Base
  launchAuditUsd: "0.01",
  kitUsd: 29,
  bundleUsd: 59,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    id: "base",
    name: "Base",
    chainId: 8453,
    rpc: process.env.BASE_RPC_URL || "https://mainnet.base.org",
    explorer: "https://basescan.org/tx/",
    decimals: 6,
    tokens: {
      USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    },
  },
  arbitrum: {
    id: "arbitrum",
    name: "Arbitrum One",
    chainId: 42161,
    rpc: process.env.ARBITRUM_RPC_URL || "https://arb1.arbitrum.io/rpc",
    explorer: "https://arbiscan.io/tx/",
    decimals: 6,
    tokens: {
      USDC: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
      USDT: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
    },
  },
  polygon: {
    id: "polygon",
    name: "Polygon",
    chainId: 137,
    rpc: process.env.POLYGON_RPC_URL || "https://polygon-rpc.com",
    explorer: "https://polygonscan.com/tx/",
    decimals: 6,
    tokens: {
      USDC: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      USDT: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    },
  },
  ethereum: {
    id: "ethereum",
    name: "Ethereum Mainnet",
    chainId: 1,
    rpc: process.env.ETH_RPC_URL || "https://ethereum-rpc.publicnode.com",
    explorer: "https://etherscan.io/tx/",
    decimals: 6,
    tokens: {
      USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    },
  },
  optimism: {
    id: "optimism",
    name: "Optimism",
    chainId: 10,
    rpc: process.env.OPTIMISM_RPC_URL || "https://mainnet.optimism.io",
    explorer: "https://optimistic.etherscan.io/tx/",
    decimals: 6,
    tokens: {
      USDC: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
      USDT: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58",
    },
  },
};

export const GUIDE_SLUGS = [
  {
    slug: "free-ai-tool-directories-2026",
    title: "Best Free AI Tool & SaaS Launch Directories (2026 Audited List)",
    h1: "36+ Free vs Paid AI & SaaS Launch Directories Audited in 2026",
    summary:
      "Stop burning $50–$299 on dead directory listings. Here are the verified free registries, DoFollow backlinks, and exact technical checks required before submitting.",
    faqs: [
      {
        q: "Which free AI and SaaS directories actually pass DoFollow links or real developer traffic?",
        a: "GitHub awesome-lists, AlternativeTo, SaaSHub, Dev.to, Official MCP Registry, Glama, Hacker News Show HN, and Product Hunt drive real referral clicks without pay-to-play fees.",
      },
      {
        q: "Why do automated directory bots reject live SaaS sites?",
        a: "Many PR checkers and crawlers send HTTP HEAD / and HEAD /sitemap.xml requests or require a live 1200x630 og:image—if your server returns 404 on HEAD, the submission fails immediately.",
      },
    ],
  },
  {
    slug: "mcp-server-registries-submission-guide",
    title: "MCP Server Registries & Directories Submission Guide (2026)",
    h1: "How to Get Your Remote MCP Server Indexed Across Official Registry, Glama & Awesome Lists",
    summary:
      "Exact PR rules, server.json constraints, readOnlyHint tool annotations, and Glama connector verification steps tested across 17 live MCP deployments.",
    faqs: [
      {
        q: "Why do awesome-remote-mcp-servers PRs fail CI checks?",
        a: "CI checks require an active Glama connector badge returning HTTP 200, a reachable Streamable HTTP /mcp endpoint, and valid HEAD / status.",
      },
      {
        q: "What makes TensorBlock/awesome-mcp-servers close multi-tool PRs?",
        a: "Maintainers enforce one repository per pull request in a single category markdown file under docs/, plus clean transport and auth metadata.",
      },
    ],
  },
  {
    slug: "x402-agent-marketplaces-checklist",
    title: "x402 Agent Marketplaces & Paid API Discovery Checklist (Base USDC)",
    h1: "Getting Paid by AI Agents: x402scan, PayAPI Market & HIVE402 Verification Rules",
    summary:
      "Why returning 400 on empty requests hides your API from x402scan, how PayAPI Market validates sample_input + contact_email, and how HIVE402 probes Base USDC routes.",
    faqs: [
      {
        q: "Why must a paid x402 endpoint return HTTP 402 before query-parameter validation?",
        a: "Discovery crawlers like x402scan and @agentcash/discovery call your endpoint with zero parameters first. Returning 400 instead of 402 with PAYMENT-REQUIRED causes silent indexing failure.",
      },
      {
        q: "Which files do agentic marketplaces check on your domain?",
        a: "Crawlers inspect /.well-known/x402.json, /openapi.json (with x-payment-info), /llms.txt, and the Base64 PAYMENT-REQUIRED header carrying extensions.bazaar schema.",
      },
    ],
  },
  {
    slug: "paid-directory-traps-indie-hackers",
    title: "Paid Directory Traps & Fake Bounty Scams Indie Founders Should Skip",
    h1: "Paid Directory Traps, Dead Bots & Pay-to-List Schemes Audited (2026)",
    summary:
      "An empirical breakdown of directories charging $1–$299 for zero-traffic listings, locked awesome-list repos, and un-escrowed bounty traps.",
    faqs: [
      {
        q: "Are pay-to-skip-the-queue AI directories worth $49–$199?",
        a: "Usually no unless they prove verified organic search traffic or category sponsorship. Many clone directories charge $29–$99 on domains with near-zero real buyer sessions.",
      },
      {
        q: "How can founders verify a directory before paying?",
        a: "Check HTTP status, robots.txt crawlability, whether outbound links are rel=nofollow/ugc, and inspect real referral volume before paying any listing fee.",
      },
    ],
  },
  {
    slug: "product-launch-readiness-checklist",
    title: "12-Point SaaS & AI Launch Readiness Preflight Checklist",
    h1: "The 12-Point Technical Preflight Before Launching on Product Hunt, HN or Directories",
    summary:
      "Audit GET/HEAD 200 status, 1200x630 og:image, canonical tags, JSON-LD, AI crawler robots.txt rules, llms.txt, and transparent checkout signals in one run.",
    faqs: [
      {
        q: "What breaks most Product Hunt and social launch previews?",
        a: "Missing or broken og:image URLs (not 1200x630 PNG/JPG returning 200) or truncated meta descriptions over 160 characters.",
      },
      {
        q: "Does blocking GPTBot or ClaudeBot in robots.txt hurt launch visibility?",
        a: "Yes. Allowing AI search crawlers and exposing /llms.txt helps ChatGPT Search, Perplexity, and Claude cite your product directly after launch.",
      },
    ],
  },
];
