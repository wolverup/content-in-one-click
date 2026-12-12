// Content IN One Click — Configuration & Prompt Templates
// Edit this file to customize APIs, chains, and AI prompts

export const CONFIG = {
  // App Info
  appName: 'Content IN One Click',
  version: '1.0.0',
  author: '@WOLV090',
  
  // API Endpoints (all free tiers)
  apis: {
    coingecko: 'https://api.coingecko.com/api/v3',
    dexScreener: 'https://api.dexscreener.com/latest/dex',
    etherscan: 'https://api.etherscan.io/api',
    bscscan: 'https://api.bscscan.com/api',
    polygonscan: 'https://api.polygonscan.com/api',
    arbiscan: 'https://api.arbiscan.io/api',
    optimistic: 'https://api-optimistic.etherscan.io/api',
    basescan: 'https://api.basescan.org/api',
    avaxscan: 'https://api.snowtrace.io/api',
    defillama: 'https://api.llama.fi',
    arkham: 'https://api.arkhamintelligence.com',
    wolverEye: 'https://wolverbot.online/api', // Your WolverEye API
  },

  // API Keys (set via environment or prompt user)
  // For production, use a proxy to hide keys
  apiKeys: {
    etherscan: '', // Set via UI or env
    bscscan: '',
    polygonscan: '',
    arbiscan: '',
    optimistic: '',
    basescan: '',
    avaxscan: '',
    arkham: '',
    wolverEye: '',
  },

  // Supported Chains
  chains: {
    ethereum: { id: 1, name: 'Ethereum', symbol: 'ETH', explorer: 'etherscan', logo: '🔷', rpc: 'https://eth.llamarpc.com' },
    bsc: { id: 56, name: 'BSC', symbol: 'BNB', explorer: 'bscscan', logo: '🟡', rpc: 'https://bsc-dataseed.binance.org' },
    polygon: { id: 137, name: 'Polygon', symbol: 'MATIC', explorer: 'polygonscan', logo: '🟣', rpc: 'https://polygon-rpc.com' },
    arbitrum: { id: 42161, name: 'Arbitrum', symbol: 'ETH', explorer: 'arbiscan', logo: '🔵', rpc: 'https://arb1.arbitrum.io/rpc' },
    optimism: { id: 10, name: 'Optimism', symbol: 'ETH', explorer: 'optimistic', logo: '🔴', rpc: 'https://mainnet.optimism.io' },
    base: { id: 8453, name: 'Base', symbol: 'ETH', explorer: 'basescan', logo: '🔵', rpc: 'https://mainnet.base.org' },
    avalanche: { id: 43114, name: 'Avalanche', symbol: 'AVAX', explorer: 'avaxscan', logo: '🔺', rpc: 'https://api.avax.network/ext/bc/C/rpc' },
  },

  // Chain detection by address prefix (basic)
  chainDetection: {
    // All EVM chains use 0x prefix - we'll use DexScreener to detect
    defaultChain: 'ethereum',
  },

  // Rate Limiting (requests per second)
  rateLimits: {
    coingecko: 30,
    dexScreener: 300,
    etherscan: 5,
    defillama: 100,
    arkham: 2,
    wolverEye: 10,
  },

  // UI Settings
  ui: {
    theme: 'dark',
    primaryColor: '#64ffda',
    bgColor: '#0a192f',
    fontFamily: 'Inter',
    animationsEnabled: true,
    maxResearchCards: 8,
    maxAngles: 3,
  },

  // Export Settings
  export: {
    formats: ['markdown', 'json', 'txt', 'zip'],
    includeTimestamp: true,
    includeBranding: true,
  },
};

// ═══════════════════════════════════════════════════════════════
// PROMPT TEMPLATES — YOUR SECRET SAUCE (version control these!)
// ═══════════════════════════════════════════════════════════════

export const PROMPT_TEMPLATES = {
  // 1. ANGLE GENERATION — Feed to LLM with research data
  // Returns 3 distinct video angles with hooks, structure, thumbnail concepts
  angles: `
You are a viral crypto YouTuber (Wolver style: high-energy, builder POV, punchy one-liners, "I built/found/discovered").
Given this token research package, generate 3 DISTINCT video angles with hooks.

RESEARCH PACKAGE:
{{RESEARCH_JSON}}

REQUIREMENTS:
- Each angle must be unique: one "Alpha/Undervalued", one "Risk/Rug Check", one "Tech/Innovation"
- Hooks must be visual + verbal (first 3 seconds)
- Structure must work for 8-min video with timestamps every 30-60s
- Thumbnail concepts must work for Canva (cyan #64ffda on navy #0a192f, bold text, 1-3 words)
- Target audience: crypto degens, 10-100x hunters, builders

OUTPUT FORMAT (valid JSON only, no markdown):
{
  "angles": [
    {
      "id": "undervalued-gem",
      "title": "Why $TOKEN Is the Most Undervalued Play in {{SECTOR}} Right Now",
      "hook": "Everyone's watching {{COMPETITOR}} but missed this 10x signal hiding in plain sight...",
      "structure": [
        "The Setup: What nobody's telling you",
        "The Data: On-chain proof they're accumulating",
        "The Team: Wallet trail leads to real builders",
        "Tokenomics: Why the math works for holders",
        "Risks: What could kill this trade",
        "Price Targets: Conservative to moon",
        "CTA: Your move + WolverEye plug"
      ],
      "thumbnail_concepts": [
        "Chart breakout + '10X?' text",
        "Wallet cluster map + 'They're Accumulating'",
        "Team photo + 'Real Builders' badge"
      ],
      "target_audience": "DeFi degens, 10-100x hunters",
      "est_views": "50k-200k",
      "difficulty": "Medium",
      "time_sensitivity": "High - act this week"
    },
    {
      "id": "rug-risk-check",
      "title": "Is $TOKEN a Rug? I Tracked Every Wallet — Here's the Truth",
      "hook": "Deployer wallet just moved $2M. Let me show you exactly where it went...",
      "structure": [
        "The Alarm: Why people are scared",
        "Deployer Forensics: Every txn traced",
        "Holder Analysis: Whales vs retail",
        "Liquidity Check: Locked or rugged?",
        "Contract Audit: Hidden functions?",
        "Verdict: Safe / Risky / Avoid",
        "CTA: Protect yourself + WolverEye"
      ],
      "thumbnail_concepts": [
        "Red warning + 'RUG CHECK' text",
        "Wallet flow diagram + 'Follow the Money'",
        "Magnifying glass on contract + 'AUDITED?'"
      ],
      "target_audience": "Safety-first investors, new degens",
      "est_views": "30k-150k",
      "difficulty": "High",
      "time_sensitivity": "Medium"
    },
    {
      "id": "tech-innovation",
      "title": "$TOKEN Just Solved {{PROBLEM}} — This Changes Everything for {{SECTOR}}",
      "hook": "I've reviewed 50+ protocols in {{SECTOR}}. This is the first one that actually works...",
      "structure": [
        "The Problem: Why {{SECTOR}} is broken",
        "The Breakthrough: How $TOKEN fixes it",
        "Technical Deep Dive: Architecture walkthrough",
        "Real Usage: Live demo / on-chain proof",
        "Competition: Why others fail",
        "Adoption Curve: Where we are now",
        "CTA: Builder perspective + WolverEye"
      ],
      "thumbnail_concepts": [
        "Code/architecture diagram + 'BREAKTHROUGH'",
        "Before/After chart + 'FIXED'",
        "Builder at laptop + 'I VERIFIED IT'"
      ],
      "target_audience": "Builders, technical investors, researchers",
      "est_views": "20k-100k",
      "difficulty": "Medium",
      "time_sensitivity": "Low"
    }
  ]
}
  `.trim(),

  // 2. FULL SCRIPT — TTS-ready, 8-minute structure
  script: `
Generate a COMPLETE 8-minute TTS-ready script for Wolver's YouTube channel.

STYLE GUIDELINES:
- Conversational, high-energy, first-person ("I found", "I tracked", "Here's what I discovered")
- Punchy one-liners every 30-60 seconds
- Timestamps [0:00], [0:45], [1:30] format
- Visual cues in [BRACKETS] for editor
- TTS pauses marked as [PAUSE]
- Natural CTAs to Telegram t.me/WOLV090
- WolverEye plugs where relevant ("I used WolverEye to find...")
- No fluff, every sentence earns its keep

ANGLE SELECTED:
{{ANGLE_JSON}}

FULL RESEARCH DATA:
{{RESEARCH_JSON}}

OUTPUT FORMAT: Plain text only (no markdown, no JSON). Include:
1. Title options (3 viral styles)
2. Description template with timestamp placeholders
3. Full script with [TIMESTAMP] [VISUAL CUE] [PAUSE] markers
4. Pinned comment template
5. Community post text
6. Twitter/X thread version (8 tweets)
  `.trim(),

  // 3. THUMBNAIL PROMPTS — Canva-ready
  thumbnails: `
Generate 5 thumbnail prompts for Canva. Brand: Cyan #64ffda on Navy #0a192f.
Style: High contrast, bold text (1-3 words max), emotional face or chart element, rule of thirds.

ANGLE:
{{ANGLE_JSON}}

RESEARCH HIGHLIGHTS:
{{RESEARCH_SUMMARY}}

OUTPUT FORMAT (JSON array):
[
  {
    "id": "thumb_1",
    "prompt": "Close-up of intense trader face, cyan glow reflection in eyes, dark navy background, dramatic lighting",
    "text_overlay": "10X SIGNAL",
    "text_position": "top-right",
    "color_accent": "#64ffda",
    "layout_hint": "Face left 1/3, text right 2/3, chart faint in bg"
  },
  {
    "id": "thumb_2",
    "prompt": "Abstract wallet cluster network visualization, nodes connecting, cyan lines on deep navy, data aesthetic",
    "text_overlay": "THEY'RE BUYING",
    "text_position": "center",
    "color_accent": "#64ffda",
    "layout_hint": "Network fills frame, text centered with glow"
  }
  // ... 3 more
]
  `.trim(),

  // 4. SHORTS CUT-DOWNS — 3 vertical scripts
  shorts: `
Create 3 vertical Short/Reel/TikTok scripts (60s each) from the main angle.
Format: Hook (0-3s) → Value (3-50s) → CTA (50-60s)
Fast pacing, Wolver energy, captions timing included.

ANGLE:
{{ANGLE_JSON}}

KEY RESEARCH POINTS:
{{RESEARCH_SUMMARY}}

OUTPUT FORMAT (JSON):
{
  "shorts": [
    {
      "id": "short_1",
      "angle": "Hook from main video",
      "script": [
        {"time": "0-3s", "text": "Hook line", "visual": "Visual cue", "caption": "Caption text"},
        {"time": "3-50s", "text": "Main value", "visual": "B-roll / screen", "caption": "Key points"},
        {"time": "50-60s", "text": "CTA", "visual": "Channel logo", "caption": "Follow for more"}
      ],
      "hashtags": ["#crypto", "#defi", "#altcoins", "#wolver"],
      "caption": "Full caption for posting"
    }
    // ... 2 more
  ]
}
  `.trim(),

  // 5. METADATA PACK — SEO & Distribution
  metadata: `
Generate complete metadata package for YouTube + X/Twitter + Telegram.

ANGLE:
{{ANGLE_JSON}}

OUTPUT FORMAT (JSON):
{
  "titles": [
    "Viral Question Style",
    "Viral Statement Style", 
    "Viral Number/List Style",
    "Viral Controversy Style",
    "Viral How-To Style"
  ],
  "tags": ["tag1", "tag2", ... 15 total],
  "description": "Full description with:\n- Hook line\n- Timestamps template\n- Links (Telegram, WolverEye, Socials)\n- Disclaimers\n- Hashtags",
  "pinned_comment": "Pinned comment with CTA + question to boost engagement",
  "community_post": "YouTube Community post text with image suggestion",
  "twitter_thread": [
    "Tweet 1: Hook + thread emoji",
    "Tweet 2: Key finding #1",
    "Tweet 3: Key finding #2",
    "Tweet 4: Key finding #3",
    "Tweet 5: Risk/contrarian take",
    "Tweet 6: Visual proof (chart/wallet)",
    "Tweet 7: Actionable takeaway",
    "Tweet 8: CTA + video link"
  ],
  "telegram_blast": "Telegram channel post with key points + video link"
}
  `.trim(),

  // 6. RESEARCH SUMMARIZER — For feeding into other prompts
  researchSummary: `
Summarize this research data into key points for content generation.
Focus on: unique findings, numbers, wallet signals, narrative tags, risks.

RESEARCH:
{{RESEARCH_JSON}}

OUTPUT FORMAT (JSON):
{
  "key_findings": ["finding1", "finding2", ...],
  "numbers": {"metric": "value", ...},
  "wallet_signals": ["signal1", "signal2", ...],
  "narrative_tags": ["tag1", "tag2", ...],
  "risks": ["risk1", "risk2", ...],
  "one_liner": "One sentence summary for hook"
}
  `.trim(),
};

// ═══════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

export function getExplorerApi(chainId) {
  const chain = Object.values(CONFIG.chains).find(c => c.id === chainId);
  return chain ? CONFIG.apis[chain.explorer] : CONFIG.apis.etherscan;
}

export function getExplorerKey(chainId) {
  const chain = Object.values(CONFIG.chains).find(c => c.id === chainId);
  return chain ? CONFIG.apiKeys[chain.explorer] : CONFIG.apiKeys.etherscan;
}

export function formatAddress(addr, chars = 6) {
  if (!addr) return '';
  const clean = addr.startsWith('0x') ? addr.slice(2) : addr;
  return `0x${clean.slice(0, chars)}...${clean.slice(-4)}`;
}

export function formatNumber(num, decimals = 2) {
  if (num === null || num === undefined || isNaN(num)) return '—';
  if (num >= 1e9) return (num / 1e9).toFixed(decimals) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(decimals) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(decimals) + 'K';
  return num.toFixed(decimals);
}

export function formatUsd(num) {
  if (num === null || num === undefined || isNaN(num)) return '—';
  return '$' + formatNumber(num, 2);
}

export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}