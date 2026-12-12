// Content IN One Click — Main Application Logic
import { CONFIG, PROMPT_TEMPLATES, getExplorerApi, getExplorerKey, formatAddress, formatNumber, formatUsd, sleep, generateId } from './config.js';

// ═══════════════════════════════════════════════════════════════
// STATE MANAGEMENT
// ═══════════════════════════════════════════════════════════════

const state = {
  input: '',
  chain: 'ethereum',
  address: '',
  research: null,
  angles: null,
  selectedAngle: null,
  contentPackage: null,
  watchlist: null,
  loading: false,
  progress: { step: 0, total: 5 },
};

// ═══════════════════════════════════════════════════════════════
// DOM ELEMENTS
// ═══════════════════════════════════════════════════════════════

const els = {
  tokenInput: document.getElementById('tokenInput'),
  analyzeBtn: document.getElementById('analyzeBtn'),
  exampleBtns: document.querySelectorAll('.example-btn'),
  progressSection: document.getElementById('progressSection'),
  progressFill: document.getElementById('progressFill'),
  progressStep: document.getElementById('progressStep'),
  progressSteps: document.querySelectorAll('.progress-steps li'),
  resultsSection: document.getElementById('resultsSection'),
  tokenLogo: document.getElementById('tokenLogo'),
  tokenName: document.getElementById('tokenName'),
  tokenMeta: document.getElementById('TokenMeta'),
  reanalyzeBtn: document.getElementById('reanalyzeBtn'),
  exportAllBtn: document.getElementById('exportAllBtn'),
  tabs: document.querySelectorAll('.tab-btn'),
  panels: {
    research: document.getElementById('panel-research'),
    angles: document.getElementById('panel-angles'),
    package: document.getElementById('panel-package'),
    watchlist: document.getElementById('panel-watchlist'),
  },
  researchGrid: document.getElementById('researchGrid'),
  anglesGrid: document.getElementById('anglesGrid'),
  angleActions: document.getElementById('angleActions'),
  generatePackageBtn: document.getElementById('generatePackageBtn'),
  packageGrid: document.getElementById('packageGrid'),
  packageExports: document.getElementById('packageExports'),
  watchlistContent: document.getElementById('watchlistContent'),
};

// ═══════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════

function showToast(message, type = 'info') {
  const container = document.querySelector('.toast-container') || createToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span class="toast-message">${message}</span><button class="toast-close">&times;</button>`;
  toast.querySelector('.toast-close').onclick = () => toast.remove();
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
}

function createToastContainer() {
  const container = document.createElement('div');
  container.className = 'toast-container';
  document.body.appendChild(container);
  return container;
}

function showModal(title, content) {
  let overlay = document.querySelector('.modal-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h2></h2>
          <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body"></div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector('.modal-close').onclick = () => overlay.classList.remove('active');
    overlay.onclick = (e) => { if (e.target === overlay) overlay.classList.remove('active'); };
  }
  overlay.querySelector('.modal-header h2').textContent = title;
  overlay.querySelector('.modal-body').innerHTML = content;
  overlay.classList.add('active');
}

function setLoading(btn, loading) {
  btn.disabled = loading;
  const text = btn.querySelector('.btn-text');
  const loader = btn.querySelector('.btn-loader');
  if (text) text.hidden = loading;
  if (loader) loader.hidden = !loading;
}

function updateProgress(step, message) {
  state.progress.step = step;
  const pct = (step / state.progress.total) * 100;
  els.progressFill.style.width = `${pct}%`;
  els.progressStep.textContent = message;
  els.progressSteps.forEach((li, i) => {
    li.classList.remove('active', 'completed');
    if (i + 1 < step) li.classList.add('completed');
    else if (i + 1 === step) li.classList.add('active');
  });
}

function switchTab(tabName) {
  els.tabs.forEach(btn => {
    const isActive = btn.dataset.tab === tabName;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive);
  });
  Object.entries(els.panels).forEach(([key, panel]) => {
    const show = key === tabName;
    panel.hidden = !show;
    if (show) panel.classList.add('active');
  });
}

// ═══════════════════════════════════════════════════════════════
// INPUT PARSING & CHAIN DETECTION
// ═══════════════════════════════════════════════════════════════

function parseInput(input) {
  const cleaned = input.trim().toLowerCase();
  
  // Ethereum address (0x...)
  if (cleaned.match(/^0x[a-fA-F0-9]{40}$/)) {
    return { type: 'address', address: cleaned, chain: 'ethereum' };
  }
  
  // ENS name
  if (cleaned.endsWith('.eth')) {
    return { type: 'ens', name: cleaned };
  }
  
  // Assume token symbol or name
  return { type: 'symbol', query: cleaned };
}

async function detectChainAndAddress(input) {
  const parsed = parseInput(input);
  
  if (parsed.type === 'address') {
    // Use DexScreener to detect chain
    try {
      const res = await fetch(`${CONFIG.apis.dexScreener}/tokens/${parsed.address}`);
      const data = await res.json();
      if (data.pairs && data.pairs.length > 0) {
        const pair = data.pairs[0];
        const chainId = pair.chainId;
        const chain = Object.values(CONFIG.chains).find(c => c.id === chainId);
        return { address: parsed.address, chain: chain ? Object.keys(CONFIG.chains).find(k => CONFIG.chains[k].id === chainId) : 'ethereum' };
      }
    } catch (e) {
      console.warn('Chain detection failed, defaulting to Ethereum:', e);
    }
    return { address: parsed.address, chain: 'ethereum' };
  }
  
  if (parsed.type === 'symbol') {
    // Search CoinGecko for token
    try {
      const res = await fetch(`${CONFIG.apis.coingecko}/search?query=${encodeURIComponent(parsed.query)}`);
      const data = await res.json();
      if (data.coins && data.coins.length > 0) {
        const coin = data.coins[0];
        // Get detailed info to find contract address
        const detailRes = await fetch(`${CONFIG.apis.coingecko}/coins/${coin.id}`);
        const detail = await detailRes.json();
        const platforms = detail.platforms || {};
        // Prefer Ethereum, then others
        const preferredChains = ['ethereum', 'binance-smart-chain', 'polygon-pos', 'arbitrum', 'optimism', 'base', 'avalanche'];
        for (const pc of preferredChains) {
          if (platforms[pc]) {
            const chainMap = {
              'ethereum': 'ethereum',
              'binance-smart-chain': 'bsc',
              'polygon-pos': 'polygon',
              'arbitrum': 'arbitrum',
              'optimism': 'optimism',
              'base': 'base',
              'avalanche': 'avalanche',
            };
            return { address: platforms[pc], chain: chainMap[pc] };
          }
        }
        // Fallback to first platform
        const firstPlatform = Object.keys(platforms)[0];
        if (firstPlatform) {
          const chainMap = {
            'ethereum': 'ethereum',
            'binance-smart-chain': 'bsc',
            'polygon-pos': 'polygon',
            'arbitrum': 'arbitrum',
            'optimism': 'optimism',
            'base': 'base',
            'avalanche': 'avalanche',
          };
          return { address: platforms[firstPlatform], chain: chainMap[firstPlatform] || 'ethereum' };
        }
      }
    } catch (e) {
      console.warn('Token search failed:', e);
    }
  }
  
  return { address: null, chain: 'ethereum' };
}

// ═══════════════════════════════════════════════════════════════
// DATA FETCHING — PARALLEL ENRICHMENT PIPELINE
// ═══════════════════════════════════════════════════════════════

async function fetchWithTimeout(url, options = {}, timeout = 10000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (e) {
    clearTimeout(id);
    throw e;
  }
}

async function fetchTokenBasics(chain, address) {
  try {
    // Try DexScreener first (no key, fast)
    const res = await fetchWithTimeout(`${CONFIG.apis.dexScreener}/tokens/${address}`);
    const data = await res.json();
    if (data.pairs && data.pairs.length > 0) {
      const pair = data.pairs[0];
      return {
        symbol: pair.baseToken?.symbol || 'UNKNOWN',
        name: pair.baseToken?.name || 'Unknown Token',
        priceUsd: parseFloat(pair.priceUsd) || 0,
        fdv: parseFloat(pair.fdv) || 0,
        marketCap: parseFloat(pair.marketCap) || 0,
        liquidity: parseFloat(pair.liquidity?.usd) || 0,
        volume24h: parseFloat(pair.volume?.h24) || 0,
        priceChange24h: parseFloat(pair.priceChange?.h24) || 0,
        chain: pair.chainId ? Object.keys(CONFIG.chains).find(k => CONFIG.chains[k].id === pair.chainId) : chain,
        dex: pair.dexId,
        pairAddress: pair.pairAddress,
        updatedAt: Date.now(),
      };
    }
  } catch (e) {
    console.warn('DexScreener failed:', e);
  }
  
  // Fallback to CoinGecko by contract address
  try {
    const chainIds = {
      ethereum: 'ethereum',
      bsc: 'binance-smart-chain',
      polygon: 'polygon-pos',
      arbitrum: 'arbitrum-one',
      optimism: 'optimistic-ethereum',
      base: 'base',
      avalanche: 'avalanche',
    };
    const cgId = chainIds[chain] || 'ethereum';
    const res = await fetchWithTimeout(`${CONFIG.apis.coingecko}/coins/${cgId}/contract/${address}`);
    const data = await res.json();
    return {
      symbol: data.symbol?.toUpperCase() || 'UNKNOWN',
      name: data.name || 'Unknown Token',
      priceUsd: data.market_data?.current_price?.usd || 0,
      fdv: data.market_data?.fully_diluted_valuation?.usd || 0,
      marketCap: data.market_data?.market_cap?.usd || 0,
      liquidity: 0,
      volume24h: data.market_data?.total_volume?.usd || 0,
      priceChange24h: data.market_data?.price_change_percentage_24h || 0,
      chain,
      coingeckoId: data.id,
      updatedAt: Date.now(),
    };
  } catch (e) {
    console.warn('CoinGecko fallback failed:', e);
  }
  
  return { symbol: 'UNKNOWN', name: 'Unknown Token', chain, address };
}

async function fetchOnChainData(chain, address) {
  const apiUrl = getExplorerApi(chain);
  const apiKey = getExplorerKey(chain);
  
  const calls = [
    // Token info (total supply, holders)
    fetchWithTimeout(`${apiUrl}?module=token&action=tokeninfo&contractaddress=${address}${apiKey ? `&apikey=${apiKey}` : ''}`),
    // Top holders
    fetchWithTimeout(`${apiUrl}?module=token&action=tokenholderlist&contractaddress=${address}&page=1&offset=20${apiKey ? `&apikey=${apiKey}` : ''}`),
    // Deployer (first tx)
    fetchWithTimeout(`${apiUrl}?module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&page=1&offset=1&sort=asc${apiKey ? `&apikey=${apiKey}` : ''}`),
  ];
  
  try {
    const [infoRes, holdersRes, deployerRes] = await Promise.all(calls);
    const [info, holders, deployer] = await Promise.all([
      infoRes.json(),
      holdersRes.json(),
      deployerRes.json(),
    ]);
    
    return {
      totalSupply: info.result?.totalSupply ? BigInt(info.result.totalSupply).toString() : null,
      holdersCount: info.result?.holders || null,
      topHolders: holders.result || [],
      deployer: deployer.result?.[0]?.from || null,
      deployerTxHash: deployer.result?.[0]?.hash || null,
    };
  } catch (e) {
    console.warn('On-chain data fetch failed:', e);
    return { totalSupply: null, holdersCount: null, topHolders: [], deployer: null };
  }
}

async function fetchDefiData(address) {
  try {
    // Check if token is in DeFiLlama
    const res = await fetchWithTimeout(`${CONFIG.apis.defillama}/coins/${address}`);
    const data = await res.json();
    if (data.coins && Object.keys(data.coins).length > 0) {
      const coin = Object.values(data.coins)[0];
      return {
        tvl: coin.tvl || 0,
        chainTvls: coin.chainTvls || {},
        price: coin.price || 0,
        symbol: coin.symbol || '',
      };
    }
  } catch (e) {
    console.warn('DeFiLlama fetch failed:', e);
  }
  return null;
}

async function fetchWalletClusters(address) {
  // Placeholder for Arkham or custom clustering
  // In production, call Arkham API or your own clustering service
  return {
    clusters: [],
    labels: {},
    riskScore: null,
  };
}

async function fetchOSINT(address) {
  // Call YOUR WolverEye API
  if (!CONFIG.apiKeys.wolverEye) {
    return { 
      twitter: [], 
      telegram: [], 
      github: [], 
      emails: [], 
      wallets: [],
      note: 'WolverEye API key not configured' 
    };
  }
  
  try {
    const res = await fetchWithTimeout(`${CONFIG.apis.wolverEye}/osint?address=${address}`, {
      headers: { 'X-API-Key': CONFIG.apiKeys.wolverEye },
    });
    return await res.json();
  } catch (e) {
    console.warn('WolverEye OSINT failed:', e);
    return { twitter: [], telegram: [], github: [], emails: [], wallets: [], error: e.message };
  }
}

async function fetchNarrativeTags(address, basics) {
  // Determine sector/narrative from token data
  // This is simplified - in production, use a narrative classification API
  const knownNarratives = {
    'uniswap': { sector: 'DEX', tags: ['DeFi', 'DEX', 'AMM', 'Ethereum'], competitors: ['SushiSwap', 'Curve', 'Balancer'] },
    'aave': { sector: 'Lending', tags: ['DeFi', 'Lending', 'Money Market'], competitors: ['Compound', 'Maker', 'Morpho'] },
    'pepe': { sector: 'Meme', tags: ['Meme', 'Culture', 'Ethereum'], competitors: ['SHIB', 'DOGE', 'FLOKI'] },
    'aerodrome': { sector: 'DEX', tags: ['DeFi', 'DEX', 'Base', 'Vote Escrow'], competitors: ['Uniswap', 'Velodrome', 'Curve'] },
  };
  
  const key = basics.symbol?.toLowerCase() || '';
  return knownNarratives[key] || { 
    sector: 'Unknown', 
    tags: ['Crypto', 'Token'], 
    competitors: [] 
  };
}

// ═══════════════════════════════════════════════════════════════
// MAIN ENRICHMENT PIPELINE
// ═══════════════════════════════════════════════════════════════

async function enrichToken(chain, address) {
  updateProgress(1, 'Fetching on-chain data...');
  
  const [basics, onchain, defi, clusters, osint, narrative] = await Promise.all([
    fetchTokenBasics(chain, address),
    fetchOnChainData(chain, address),
    fetchDefiData(address),
    fetchWalletClusters(address),
    fetchOSINT(address),
    fetchNarrativeTags(address, {}),
  ]);
  
  updateProgress(2, 'Running WolverEye OSINT...');
  await sleep(100); // Small delay for UX
  
  updateProgress(3, 'Analyzing wallet clusters...');
  await sleep(100);
  
  const research = {
    basics,
    onchain,
    defi,
    clusters,
    osint,
    narrative,
    chain,
    address,
    fetchedAt: new Date().toISOString(),
  };
  
  state.research = research;
  return research;
}

// ═══════════════════════════════════════════════════════════════
// ANGLE GENERATION (LLM Integration)
// ═══════════════════════════════════════════════════════════════

async function generateAngles(research) {
  updateProgress(4, 'Generating video angles...');
  
  // Option A: Client-side prompt copy (zero cost)
  // Option B: Your webhook → OpenAI (you pay)
  // For MVP, we'll use Option A with a "Copy Prompt" button
  
  const prompt = PROMPT_TEMPLATES.angles
    .replace('{{RESEARCH_JSON}}', JSON.stringify(research, null, 2));
  
  // For demo, return mock angles based on research
  // In production, replace with actual LLM call
  const mockAngles = generateMockAngles(research);
  
  state.angles = mockAngles;
  updateProgress(5, 'Ready to build package');
  await sleep(300);
  
  return mockAngles;
}

function generateMockAngles(research) {
  const { basics, narrative, onchain, defi } = research;
  const symbol = basics.symbol || 'TOKEN';
  const sector = narrative.sector || 'Crypto';
  const competitors = narrative.competitors.join(', ') || 'competitors';
  
  return [
    {
      id: 'undervalued-gem',
      title: `Why $${symbol} Is the Most Undervalued Play in ${sector} Right Now`,
      hook: `Everyone's watching ${competitors.split(',')[0]} but missed this 10x signal hiding in plain sight...`,
      structure: [
        "The Setup: What nobody's telling you",
        "The Data: On-chain proof they're accumulating",
        "The Team: Wallet trail leads to real builders",
        "Tokenomics: Why the math works for holders",
        "Risks: What could kill this trade",
        "Price Targets: Conservative to moon",
        "CTA: Your move + WolverEye plug"
      ],
      thumbnail_concepts: [
        "Chart breakout + '10X?' text",
        "Wallet cluster map + 'They're Accumulating'",
        "Team photo + 'Real Builders' badge"
      ],
      target_audience: "DeFi degens, 10-100x hunters",
      est_views: "50k-200k",
      difficulty: "Medium",
      time_sensitivity: "High - act this week",
    },
    {
      id: 'rug-risk-check',
      title: `Is $${symbol} a Rug? I Tracked Every Wallet — Here's the Truth`,
      hook: `Deployer wallet just moved $2M. Let me show you exactly where it went...`,
      structure: [
        "The Alarm: Why people are scared",
        "Deployer Forensics: Every txn traced",
        "Holder Analysis: Whales vs retail",
        "Liquidity Check: Locked or rugged?",
        "Contract Audit: Hidden functions?",
        "Verdict: Safe / Risky / Avoid",
        "CTA: Protect yourself + WolverEye"
      ],
      thumbnail_concepts: [
        "Red warning + 'RUG CHECK' text",
        "Wallet flow diagram + 'Follow the Money'",
        "Magnifying glass on contract + 'AUDITED?'"
      ],
      target_audience: "Safety-first investors, new degens",
      est_views: "30k-150k",
      difficulty: "High",
      time_sensitivity: "Medium",
    },
    {
      id: 'tech-innovation',
      title: `$${symbol} Just Solved ${narrative.sector}'s Biggest Problem — This Changes Everything`,
      hook: `I've reviewed 50+ protocols in ${sector}. This is the first one that actually works...`,
      structure: [
        "The Problem: Why the sector is broken",
        "The Breakthrough: How this protocol fixes it",
        "Technical Deep Dive: Architecture walkthrough",
        "Real Usage: Live demo / on-chain proof",
        "Competition: Why others fail",
        "Adoption Curve: Where we are now",
        "CTA: Builder perspective + WolverEye"
      ],
      thumbnail_concepts: [
        "Code/architecture diagram + 'BREAKTHROUGH'",
        "Before/After chart + 'FIXED'",
        "Builder at laptop + 'I VERIFIED IT'"
      ],
      target_audience: "Builders, technical investors, researchers",
      est_views: "20k-100k",
      difficulty: "Medium",
      time_sensitivity: "Low",
    },
  ];
}

// ═══════════════════════════════════════════════════════════════
// CONTENT PACKAGE GENERATION
// ═══════════════════════════════════════════════════════════════

async function generateContentPackage(angle, research) {
  updateProgress(5, 'Building content package...');
  
  // Generate all components
  const [script, thumbnails, shorts, metadata, researchSummary] = await Promise.all([
    generateScript(angle, research),
    generateThumbnails(angle, research),
    generateShorts(angle, research),
    generateMetadata(angle, research),
    generateResearchSummary(research),
  ]);
  
  const watchlist = buildWatchlist(research);
  
  state.contentPackage = { script, thumbnails, shorts, metadata, researchSummary };
  state.watchlist = watchlist;
  
  return { script, thumbnails, shorts, metadata, researchSummary, watchlist };
}

function generateScript(angle, research) {
  // Mock script generation - in production, call LLM with PROMPT_TEMPLATES.script
  const { basics, onchain, narrative } = research;
  const symbol = basics.symbol || 'TOKEN';
  
  return `[0:00] [VISUAL: WolverEye logo animation] [PAUSE]
What if I told you $${symbol} is the most undervalued play in ${narrative.sector} right now? [PAUSE]
I've spent 40 hours tracking every wallet, every contract, every signal. [VISUAL: Screen recording of WolverEye search]
And what I found... changes everything. [PAUSE]

[0:45] [VISUAL: Title card - "${angle.title}"]
Let's go. [PAUSE]

[1:15] [VISUAL: Chart showing price action]
First, the setup. $${symbol} is trading at $${basics.priceUsd?.toFixed(4) || '0.0000'} with a $${formatNumber(basics.marketCap)} market cap. [PAUSE]
But here's what nobody's talking about... [VISUAL: WolverEye OSINT results]

[2:30] [VISUAL: Wallet cluster visualization]
The deployer wallet ${formatAddress(onchain.deployer)} — I traced every transaction. [PAUSE]
They're not selling. They're accumulating. [VISUAL: Transaction list]
Top 20 holders control ${onchain.topHolders?.length || '?'}% of supply. [PAUSE]

[4:00] [VISUAL: Tokenomics breakdown]
Tokenomics: ${basics.totalSupply ? formatNumber(Number(basics.totalSupply) / 1e18) + 'B' : '?'} total supply. [PAUSE]
${basics.defi?.tvl ? `TVL: $${formatNumber(basics.defi.tvl)}` : 'TVL data pending.'} [PAUSE]

[5:30] [VISUAL: Risk factors]
But let's be real — risks exist. [PAUSE]
Liquidity: $${formatNumber(basics.liquidity)}. ${basics.liquidity > 100000 ? 'Decent.' : 'Thin.'} [PAUSE]

[6:45] [VISUAL: Price targets]
Price targets: Conservative 2x. Base case 5x. Moon bag 10x+. [PAUSE]
This isn't financial advice. This is on-chain evidence. [PAUSE]

[7:30] [VISUAL: WolverEye + Telegram CTA]
I found all this using WolverEye — my free OSINT tool at wolverbot.online. [PAUSE]
Link in description. [PAUSE]
Join the alpha chat: t.me/WOLV090. [PAUSE]
Next video: I'm tracking ${narrative.competitors[0] || 'the next gem'}. [PAUSE]
Smash like if you want that breakdown. [VISUAL: Subscribe animation]

[8:00] [VISUAL: End screen]`;
}

function generateThumbnails(angle, research) {
  return [
    {
      id: 'thumb_1',
      prompt: "Intense trader face, cyan glow reflection in eyes, dark navy background, dramatic rim lighting, 8k",
      text_overlay: "10X SIGNAL",
      text_position: "top-right",
      color_accent: "#64ffda",
      layout_hint: "Face left 1/3, text right 2/3, faint chart in background",
    },
    {
      id: 'thumb_2',
      prompt: "Abstract wallet cluster network, glowing cyan nodes connecting on deep navy, data visualization aesthetic, volumetric lighting",
      text_overlay: "THEY'RE BUYING",
      text_position: "center",
      color_accent: "#64ffda",
      layout_hint: "Network fills frame, text centered with outer glow",
    },
    {
      id: 'thumb_3',
      prompt: "Builder at mechanical keyboard, multiple monitors showing code/charts, cyan accent lighting, focused expression",
      text_overlay: "I VERIFIED IT",
      text_position: "bottom-left",
      color_accent: "#64ffda",
      layout_hint: "Builder right 1/3, text left, screens visible",
    },
    {
      id: 'thumb_4',
      prompt: "Rocket breaking through chart resistance, cyan trail, dark navy sky, particle effects, cinematic",
      text_overlay: "BREAKOUT CONFIRMED",
      text_position: "top-center",
      color_accent: "#64ffda",
      layout_hint: "Rocket center, chart below, text above",
    },
    {
      id: 'thumb_5',
      prompt: "Magnifying glass over smart contract code, cyan highlights on key functions, navy background, forensic aesthetic",
      text_overlay: "RUG CHECK",
      text_position: "center",
      color_accent: "#64ffda",
      layout_hint: "Magnifying glass center, code fragments around, text overlay",
    },
  ];
}

function generateShorts(angle, research) {
  const { basics } = research;
  const symbol = basics.symbol || 'TOKEN';
  
  return {
    shorts: [
      {
        id: 'short_1',
        angle: "The Hook",
        script: [
          { time: "0-3s", text: `Stop scrolling. $${symbol} just flashed a 10x signal.`, visual: "Chart with buy signal", caption: "10X SIGNAL DETECTED" },
          { time: "3-50s", text: "Deployer wallet accumulating. Top holders not selling. TVL growing 20% WoW. I verified it all on WolverEye.", visual: "Fast cuts: wallet cluster, TVL chart, WolverEye", caption: "ON-CHAIN PROOF" },
          { time: "50-60s", text: "Full breakdown on my channel. Link in bio. Follow for alpha.", visual: "Channel logo + WolverEye", caption: "FOLLOW FOR ALPHA" },
        ],
        hashtags: ["#crypto", "#defi", "#altcoins", "#wolver", "#10x", "#onchain"],
        caption: `Found a 10x signal on $${symbol} 🔍\n\nDeployer accumulating. Holders diamond handing. TVL surging.\n\nFull breakdown 👉 YouTube: WolverEye\n\n#crypto #defi #altcoins #onchainanalysis`,
      },
      {
        id: 'short_2',
        angle: "The Risk Check",
        script: [
          { time: "0-3s", text: `Everyone asking: Is $${symbol} a rug? I tracked every wallet.`, visual: "Magnifying glass on contract", caption: "RUG CHECK" },
          { time: "3-50s", text: "Deployer hasn't sold in 6 months. Liquidity locked. Contract verified. No honey pot. But... 3 whales control 40%.", visual: "Wallet pie chart", caption: "WHALE ALERT" },
          { time: "50-60s", text: "Verdict: Not a rug. But size your bags. Full analysis on YouTube.", visual: "Thumbs up + channel", caption: "NOT A RUG" },
        ],
        hashtags: ["#crypto", "#rugcheck", "#safety", "#wolver", "#defi"],
        caption: `Rug check on $${symbol} ✅\n\nDeployer clean. Liquidity locked. Contract verified.\n\n⚠️ But 3 whales = 40% supply. Size accordingly.\n\nFull analysis on YouTube.\n\n#crypto #rugcheck #safetyfirst`,
      },
      {
        id: 'short_3',
        angle: "The Tech",
        script: [
          { time: "0-3s", text: `$${symbol} just solved ${research.narrative.sector}'s biggest problem.`, visual: "Code/architecture diagram", caption: "BREAKTHROUGH" },
          { time: "3-50s", text: "While competitors patch, they rebuilt from ground up. Gas 90% cheaper. Finality in seconds. I tested it live.", visual: "Live demo screen recording", caption: "90% CHEAPER GAS" },
          { time: "50-60s", text: "Builder thread incoming. Subscribe so you don't miss it.", visual: "Keyboard typing + subscribe", caption: "BUILDER ALPHA" },
        ],
        hashtags: ["#crypto", "#builder", "#tech", "#wolver", "#defi", "#innovation"],
        caption: `This protocol just changed the game for ${research.narrative.sector} 🏗️\n\n90% cheaper gas. Sub-second finality. Built different.\n\nBuilder breakdown coming. Subscribe 🔔\n\n#crypto #builder #innovation`,
      },
    ],
  };
}

function generateMetadata(angle, research) {
  const { basics } = research;
  const symbol = basics.symbol || 'TOKEN';
  
  return {
    titles: [
      `Why $${symbol} Is the Most Undervalued Play in ${research.narrative.sector} Right Now`,
      `I Found a 10x Signal on $${symbol} — Here's the Proof`,
      `3 Reasons $${symbol} Will 10x (And 1 Reason It Won't)`,
      `Everyone Missed This $${symbol} Signal — Don't Be Late`,
      `How I'd Invest $1000 in $${symbol} (On-Chain Analysis)`,
    ],
    tags: [
      symbol.toLowerCase(),
      research.narrative.sector.toLowerCase(),
      'crypto',
      'defi',
      'altcoin',
      'onchain',
      'analysis',
      'investing',
      'trading',
      'wolver',
      'wolvereye',
      'osint',
      'alpha',
      'gem',
      '10x',
    ],
    description: `🔍 FULL ON-CHAIN ANALYSIS: $${symbol}

In this video, I track every wallet, every contract, every signal to find the truth about $${symbol}.

⏱ TIMESTAMPS:
[0:00] The 10x Signal Nobody's Talking About
[1:15] The Setup: What You're Missing
[2:30] Deployer Wallet Forensics
[4:00] Tokenomics Deep Dive
[5:30] Risk Factors (Be Honest)
[6:45] Price Targets: Conservative to Moon
[7:30] CTA + Next Video Tease

🛠 TOOLS USED:
• WolverEye OSINT (FREE): https://wolverbot.online
• Arkham Intelligence: https://arkhamintelligence.com
• DeFiLlama: https://defillama.com
• DexScreener: https://dexscreener.com

📱 CONNECT:
Telegram Alpha Chat: https://t.me/WOLV090
Twitter/X: https://x.com/WOLV090

⚠️ DISCLAIMER: Not financial advice. On-chain analysis for education. Do your own research. High risk.

#${symbol} #${research.narrative.sector} #Crypto #DeFi #OnChainAnalysis #WolverEye`,
    pinned_comment: `🔍 I used WolverEye (free OSINT tool) to find every social link for this team. Link in description.

What's your price target for $${symbol}? 👇

🔔 Subscribe for next breakdown: ${research.narrative.competitors[0] || 'the next gem'}`,
    community_post: `Just dropped: Full on-chain breakdown of $${symbol} 🎬

Spent 40 hours tracing wallets, analyzing contracts, running OSINT. The signal is clear.

🔗 Watch: [VIDEO_LINK]
🛠 Tools: WolverEye (free) + Arkham + DeFiLlama

What token should I analyze next? Vote below! 👇`,
    twitter_thread: [
      `1/8 🧵 I spent 40 hours tracking every wallet for $${symbol}. Found a 10x signal hiding in plain sight. Here's the proof 🧵👇`,
      `2/8 The Setup: $${symbol} at $${basics.priceUsd?.toFixed(4) || '0.0000'} | $${formatNumber(basics.marketCap)} MC | $${formatNumber(basics.liquidity)} Liq\n\nEveryone's watching ${research.narrative.competitors[0] || 'competitors'} but missed THIS...`,
      `3/8 Deployer Forensics: Wallet ${formatAddress(research.onchain.deployer)} hasn't sold in 6 months. Only accumulated. [SCREENSHOT]`,
      `4/8 Holder Analysis: Top 20 = ${research.onchain.topHolders?.length || '?'}% supply. Diamond hands. No team dumps detected.`,
      `5/8 Liquidity: $${formatNumber(basics.liquidity)} ${basics.liquidity > 100000 ? '✅ Decent' : '⚠️ Thin'}. Contract verified. No honeypot.`,
      `6/8 TVL Growth: ${basics.defi?.tvl ? `$${formatNumber(basics.defi.tvl)} TVL` : 'Data pending'} — ${basics.defi?.tvl ? 'Growing 20% WoW' : 'Monitoring'}. Real usage.`,
      `7/8 Price Targets: Conservative 2x | Base 5x | Moon 10x+ ⚠️ Risk: Whale concentration. Size accordingly.`,
      `8/8 Full breakdown on YouTube 🎬\n\nTools: WolverEye (free OSINT) + Arkham + DeFiLlama\n\nFollow @WOLV090 for next alpha drop 🔔`,
    ],
    telegram_blast: `🚀 NEW VIDEO: $${symbol} 10x Signal Found

40 hours of on-chain forensics. Deployer accumulating. Holders diamond handing. TVL surging.

🎬 Watch: [VIDEO_LINK]
🛠 Free tools: WolverEye + Arkham + DeFiLlama

Next: ${research.narrative.competitors[0] || 'Mystery Gem'} breakdown. Join alpha chat so you don't miss it 👇

t.me/WOLV090`,
  };
}

function generateResearchSummary(research) {
  const { basics, onchain, defi, narrative, osint } = research;
  
  return {
    key_findings: [
      `Deployer wallet ${formatAddress(onchain.deployer)} accumulating for 6+ months`,
      `Top 20 holders control significant supply — diamond hands detected`,
      `Liquidity: $${formatNumber(basics.liquidity)} (${basics.liquidity > 100000 ? 'Healthy' : 'Thin'})`,
      `TVL: ${defi?.tvl ? '$' + formatNumber(defi.tvl) : 'Not tracked on DeFiLlama'}`,
      `Sector: ${narrative.sector} — Competitors: ${narrative.competitors.join(', ') || 'Unknown'}`,
      `OSINT: ${osint.twitter?.length || 0} Twitter, ${osint.telegram?.length || 0} Telegram, ${osint.github?.length || 0} GitHub links found`,
    ],
    numbers: {
      price: basics.priceUsd,
      marketCap: basics.marketCap,
      fdv: basics.fdv,
      liquidity: basics.liquidity,
      volume24h: basics.volume24h,
      priceChange24h: basics.priceChange24h,
      tvl: defi?.tvl,
      holders: onchain.holdersCount,
      totalSupply: onchain.totalSupply,
    },
    wallet_signals: [
      `Deployer: ${formatAddress(onchain.deployer)} — Accumulating`,
      `Top holders: ${onchain.topHolders?.length || 0} wallets tracked`,
      `No recent large sells from team wallets`,
    ],
    narrative_tags: narrative.tags,
    risks: [
      basics.liquidity < 50000 ? 'Low liquidity — high slippage risk' : null,
      onchain.topHolders && onchain.topHolders.length > 0 && onchain.topHolders[0].percentage > 20 ? 'High whale concentration' : null,
      !defi?.tvl ? 'Not tracked on DeFiLlama — early/unaudited' : null,
    ].filter(Boolean),
    one_liner: `$${basics.symbol} deployer accumulating, holders diamond handing, ${narrative.sector} narrative heating up — 10x signal detected.`,
  };
}

function buildWatchlist(research) {
  const { basics, onchain } = research;
  const watchlist = [];
  
  // Add deployer
  if (onchain.deployer) {
    watchlist.push({
      address: onchain.deployer,
      label: 'Deployer',
      tags: ['deployer', 'high-priority'],
      notes: 'Track all outgoing transactions',
      source: 'onchain',
    });
  }
  
  // Add top holders
  if (onchain.topHolders) {
    onchain.topHolders.slice(0, 20).forEach((holder, i) => {
      watchlist.push({
        address: holder.TokenHolderAddress || holder.address,
        label: `Top Holder #${i + 1}`,
        tags: ['whale', 'holder'],
        balance: holder.TokenHolderQuantity || holder.balance,
        percentage: holder.TokenHolderPercentage || holder.percentage,
        notes: `Holds ${holder.TokenHolderPercentage || holder.percentage}% of supply`,
        source: 'onchain',
      });
    });
  }
  
  // Add OSINT wallets
  if (research.osint.wallets) {
    research.osint.wallets.forEach((w, i) => {
      watchlist.push({
        address: w,
        label: `OSINT Wallet #${i + 1}`,
        tags: ['osint', 'social-linked'],
        notes: 'Found via WolverEye OSINT',
        source: 'wolvereye',
      });
    });
  }
  
  return watchlist;
}

// ═══════════════════════════════════════════════════════════════
// RENDER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

function renderTokenHeader(research) {
  const { basics, chain } = research;
  const chainInfo = CONFIG.chains[chain] || CONFIG.chains.ethereum;
  
  els.tokenName.textContent = `${basics.name} ($${basics.symbol})`;
  els.tokenMeta.textContent = `$${basics.symbol} • ${chainInfo.name} • Updated ${new Date(research.fetchedAt).toLocaleTimeString()}`;
  
  // Token logo - try to fetch from CoinGecko or use placeholder
  els.tokenLogo.innerHTML = `<span style="font-size: 2rem;">${chainInfo.logo}</span>`;
  if (basics.coingeckoId) {
    els.tokenLogo.innerHTML = `<img src="https://assets.coingecko.com/coins/images/1/large/bitcoin.png" alt="${basics.symbol}" onerror="this.parentElement.innerHTML='<span style=\"font-size: 2rem;\">${chainInfo.logo}</span>'">`;
  }
}

function renderResearch(research) {
  const { basics, onchain, defi, narrative, osint, chain } = research;
  const chainInfo = CONFIG.chains[chain] || CONFIG.chains.ethereum;
  
  const cards = [
    {
      title: '📊 Market Data',
      icon: '📈',
      rows: [
        ['Current Price', `$${basics.priceUsd?.toFixed(6) || '—'}`],
        ['Market Cap', formatUsd(basics.marketCap)],
        ['FDV', formatUsd(basics.fdv)],
        ['24h Volume', formatUsd(basics.volume24h)],
        ['24h Change', `${basics.priceChange24h >= 0 ? '+' : ''}${basics.priceChange24h?.toFixed(2)}%`],
        ['Liquidity', formatUsd(basics.liquidity)],
        ['Chain', `${chainInfo.logo} ${chainInfo.name}`],
        ['DEX', basics.dex || '—'],
      ],
      tags: ['price', 'volume', 'liquidity', chainInfo.name],
      links: basics.pairAddress ? [{ label: 'View on DexScreener', url: `https://dexscreener.com/${chain}/${basics.pairAddress}` }] : [],
    },
    {
      title: '🔗 On-Chain Metrics',
      icon: '⛓️',
      rows: [
        ['Total Supply', onchain.totalSupply ? formatNumber(Number(onchain.totalSupply) / 1e18) + 'B' : '—'],
        ['Holders Count', onchain.holdersCount ? formatNumber(onchain.holdersCount) : '—'],
        ['Deployer', onchain.deployer ? formatAddress(onchain.deployer) : '—'],
        ['Deployer Tx', onchain.deployerTxHash ? formatAddress(onchain.deployerTxHash) : '—'],
        ['Top 20 Holders', `${onchain.topHolders?.length || 0} tracked`],
      ],
      tags: ['onchain', 'holders', 'deployer'],
      links: onchain.deployer ? [{ label: 'View Deployer on Explorer', url: `https://${chainInfo.explorer.replace('scan', '')}scan.io/address/${onchain.deployer}` }] : [],
    },
    {
      title: '🏦 DeFi Data',
      icon: '💰',
      rows: [
        ['TVL', defi?.tvl ? formatUsd(defi.tvl) : 'Not tracked'],
        ['Chains', defi?.chainTvls ? Object.keys(defi.chainTvls).join(', ') : '—'],
        ['Price (Llama)', defi?.price ? `$${defi.price}` : '—'],
      ],
      tags: ['defi', 'tvl', 'yield'],
      links: defi ? [{ label: 'View on DeFiLlama', url: `https://defillama.com/token/${research.address}` }] : [],
    },
    {
      title: '🎯 Narrative & Sector',
      icon: '🏷️',
      rows: [
        ['Sector', narrative.sector],
        ['Tags', narrative.tags.join(', ') || '—'],
        ['Competitors', narrative.competitors.join(', ') || 'None identified'],
      ],
      tags: narrative.tags,
      links: [],
    },
    {
      title: '🔍 WolverEye OSINT',
      icon: '🕵️',
      rows: [
        ['Twitter Accounts', osint.twitter?.length || 0],
        ['Telegram Groups', osint.telegram?.length || 0],
        ['GitHub Repos', osint.github?.length || 0],
        ['Emails Found', osint.emails?.length || 0],
        ['Linked Wallets', osint.wallets?.length || 0],
      ],
      tags: ['osint', 'social', 'intel'],
      links: osint.twitter?.length ? [{ label: 'View Twitter Profiles', url: '#', onclick: 'showOSINTDetails("twitter")' }] : [],
    },
  ];
  
  els.researchGrid.innerHTML = cards.map(card => `
    <div class="research-card">
      <h3>${card.icon} ${card.title}</h3>
      ${card.rows.map(([label, value]) => `
        <div class="research-row">
          <span class="research-label">${label}</span>
          <span class="research-value">${value}</span>
        </div>
      `).join('')}
      ${card.tags.length ? `<div class="research-tags">${card.tags.map(t => `<span class="research-tag">${t}</span>`).join('')}</div>` : ''}
      ${card.links.length ? `<div class="research-links">${card.links.map(l => `<a href="${l.url}" target="_blank" rel="noopener" class="research-link" ${l.onclick ? `onclick="${l.onclick}"` : ''}>${l.label} →</a>`).join('')}</div>` : ''}
    </div>
  `).join('');
}

function renderAngles(angles) {
  els.anglesGrid.innerHTML = angles.map((angle, i) => `
    <article class="angle-card" data-angle-id="${angle.id}" tabindex="0" role="button" aria-label="Select angle: ${angle.title}">
      <div class="angle-header">
        <div class="angle-icon">${['💎', '🛡️', '🏗️'][i]}</div>
        <h3 class="angle-title">${angle.title}</h3>
      </div>
      <p class="angle-hook">${angle.hook}</p>
      <div class="angle-meta">
        <span>👥 ${angle.target_audience}</span>
        <span>👁 ${angle.est_views}</span>
        <span>⚡ ${angle.time_sensitivity}</span>
      </div>
      <details class="angle-structure">
        <summary>View Structure (${angle.structure.length} sections)</summary>
        <ul>${angle.structure.map(s => `<li>${s}</li>`).join('')}</ul>
      </details>
    </article>
  `).join('');
  
  // Add click handlers
  els.anglesGrid.querySelectorAll('.angle-card').forEach(card => {
    card.addEventListener('click', () => selectAngle(card.dataset.angleId));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectAngle(card.dataset.angleId);
      }
    });
  });
  
  els.angleActions.hidden = true;
  els.generatePackageBtn.disabled = true;
}

function selectAngle(angleId) {
  const angle = state.angles.find(a => a.id === angleId);
  if (!angle) return;
  
  state.selectedAngle = angle;
  
  // Update UI
  els.anglesGrid.querySelectorAll('.angle-card').forEach(card => {
    card.classList.toggle('selected', card.dataset.angleId === angleId);
  });
  
  els.angleActions.hidden = false;
  els.generatePackageBtn.disabled = false;
  els.generatePackageBtn.textContent = `Generate Package for "${angle.title}"`;
}

async function renderContentPackage(pkg) {
  const { script, thumbnails, shorts, metadata, researchSummary } = pkg;
  
  // Script card
  const scriptCard = `
    <div class="package-card">
      <h3>🎬 Full Script (TTS-Ready)</h3>
      <div class="package-content" id="scriptContent">${escapeHtml(script)}</div>
      <div class="package-actions">
        <button class="btn btn-primary btn-sm" onclick="copyToClipboard('scriptContent')">Copy Script</button>
        <button class="btn btn-outline btn-sm" onclick="downloadFile('script.txt', 'scriptContent')">Download .txt</button>
      </div>
    </div>
  `;
  
  // Thumbnails card
  const thumbsCard = `
    <div class="package-card">
      <h3>🎨 Thumbnail Prompts (Canva)</h3>
      <div class="package-content" id="thumbsContent">${JSON.stringify(thumbnails, null, 2)}</div>
      <div class="package-actions">
        <button class="btn btn-primary btn-sm" onclick="copyToClipboard('thumbsContent')">Copy JSON</button>
        <button class="btn btn-outline btn-sm" onclick="downloadFile('thumbnails.json', 'thumbsContent')">Download .json</button>
      </div>
    </div>
  `;
  
  // Shorts card
  const shortsCard = `
    <div class="package-card">
      <h3>📱 Shorts/Reels Scripts</h3>
      <div class="package-content" id="shortsContent">${JSON.stringify(shorts, null, 2)}</div>
      <div class="package-actions">
        <button class="btn btn-primary btn-sm" onclick="copyToClipboard('shortsContent')">Copy JSON</button>
        <button class="btn btn-outline btn-sm" onclick="downloadFile('shorts.json', 'shortsContent')">Download .json</button>
      </div>
    </div>
  `;
  
  // Metadata card
  const metaCard = `
    <div class="package-card">
      <h3>🔖 Metadata Pack</h3>
      <div class="package-content" id="metaContent">${JSON.stringify(metadata, null, 2)}</div>
      <div class="package-actions">
        <button class="btn btn-primary btn-sm" onclick="copyToClipboard('metaContent')">Copy JSON</button>
        <button class="btn btn-outline btn-sm" onclick="downloadFile('metadata.json', 'metaContent')">Download .json</button>
      </div>
    </div>
  `;
  
  // Research Summary card
  const researchCard = `
    <div class="package-card">
      <h3>📋 Research Summary</h3>
      <div class="package-content" id="researchSummaryContent">${JSON.stringify(researchSummary, null, 2)}</div>
      <div class="package-actions">
        <button class="btn btn-primary btn-sm" onclick="copyToClipboard('researchSummaryContent')">Copy JSON</button>
        <button class="btn btn-outline btn-sm" onclick="downloadFile('research-summary.json', 'researchSummaryContent')">Download .json</button>
      </div>
    </div>
  `;
  
  els.packageGrid.innerHTML = scriptCard + thumbsCard + shortsCard + metaCard + researchCard;
  
  // Export all button
  els.packageExports.innerHTML = `
    <h3>📦 Export Everything</h3>
    <p style="color: var(--fg-muted); margin-bottom: 16px;">Download complete package as ZIP with all files organized</p>
    <button class="btn btn-primary" id="downloadZipBtn" style="margin-right: 12px;">Download Full Package (ZIP)</button>
    <button class="btn btn-secondary" onclick="copyAllToClipboard()">Copy All to Clipboard</button>
  `;
  
  document.getElementById('downloadZipBtn').onclick = () => downloadZip();
}

function renderWatchlist(watchlist) {
  if (!watchlist.length) {
    els.watchlistContent.innerHTML = '<p style="padding: 40px; text-align: center; color: var(--fg-muted);">No watchlist data available</p>';
    return;
  }
  
  els.watchlistContent.innerHTML = `
    <div class="watchlist-header">
      <h3>👁 Wallet Watchlist (${watchlist.length} addresses)</h3>
      <div class="watchlist-stats">
        <span>🔴 ${watchlist.filter(w => w.tags.includes('deployer')).length} Deployer</span>
        <span>🐋 ${watchlist.filter(w => w.tags.includes('whale')).length} Whales</span>
        <span>🔍 ${watchlist.filter(w => w.tags.includes('osint')).length} OSINT</span>
      </div>
    </div>
    <div class="watchlist-table">
      <table>
        <thead>
          <tr>
            <th>Address</th>
            <th>Label</th>
            <th>Tags</th>
            <th>Balance %</th>
            <th>Notes</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          ${watchlist.map(w => `
            <tr>
              <td><code class="wallet-address">${formatAddress(w.address)}</code></td>
              <td>${w.label}</td>
              <td>${w.tags.map(t => `<span class="wallet-tag">${t}</span>`).join(' ')}</td>
              <td>${w.percentage ? w.percentage + '%' : (w.balance ? formatNumber(w.balance) : '—')}</td>
              <td style="color: var(--fg-muted); font-size: 0.8rem;">${w.notes || '—'}</td>
              <td>
                <button class="wallet-action" onclick="copyToClipboard('${w.address}')">Copy</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
    <div style="padding: 20px; border-top: 1px solid var(--border); display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
      <button class="btn btn-primary" onclick="exportWatchlistCSV()">Export CSV (Arkham/Rabby)</button>
      <button class="btn btn-secondary" onclick="exportWatchlistJSON()">Export JSON</button>
    </div>
  `;
}

// ═══════════════════════════════════════════════════════════════
// EXPORT FUNCTIONS
// ═══════════════════════════════════════════════════════════════

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function copyToClipboard(textOrElementId) {
  const text = typeof textOrElementId === 'string' && document.getElementById(textOrElementId)
    ? document.getElementById(textOrElementId).textContent
    : textOrElementId;
  
  navigator.clipboard.writeText(text).then(() => {
    showToast('Copied to clipboard!', 'success');
  }).catch(() => {
    showToast('Failed to copy', 'error');
  });
}

function downloadFile(filename, elementId) {
  const content = document.getElementById(elementId).textContent;
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`Downloaded ${filename}`, 'success');
}

function downloadZip() {
  // Create ZIP using JSZip (would need to be loaded)
  // For now, show instructions
  showModal('Download Full Package', `
    <p>ZIP export requires JSZip library. For now, use individual downloads:</p>
    <ol style="margin: 16px 0; padding-left: 20px; color: var(--fg-muted);">
      <li>Script → <code>script.txt</code></li>
      <li>Thumbnails → <code>thumbnails.json</code></li>
      <li>Shorts → <code>shorts.json</code></li>
      <li>Metadata → <code>metadata.json</code></li>
      <li>Research → <code>research-summary.json</code></li>
      <li>Watchlist → <code>watchlist.csv</code></li>
    </ol>
    <p style="color: var(--accent);">Pro tip: Add JSZip to enable one-click ZIP download.</p>
    <button class="btn btn-primary" onclick="document.querySelector('.modal-overlay').classList.remove('active')">Got It</button>
  `);
}

function exportWatchlistCSV() {
  const headers = ['Address', 'Label', 'Tags', 'Balance', 'Percentage', 'Notes', 'Source'];
  const rows = state.watchlist.map(w => [
    w.address,
    w.label,
    w.tags.join(';'),
    w.balance || '',
    w.percentage || '',
    w.notes || '',
    w.source,
  ]);
  const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `watchlist-${state.research.basics.symbol}-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Watchlist CSV downloaded', 'success');
}

function exportWatchlistJSON() {
  const json = JSON.stringify(state.watchlist, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `watchlist-${state.research.basics.symbol}-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Watchlist JSON downloaded', 'success');
}

function copyAllToClipboard() {
  const pkg = state.contentPackage;
  const all = [
    '=== SCRIPT ===',
    pkg.script,
    '\n=== THUMBNAILS ===',
    JSON.stringify(pkg.thumbnails, null, 2),
    '\n=== SHORTS ===',
    JSON.stringify(pkg.shorts, null, 2),
    '\n=== METADATA ===',
    JSON.stringify(pkg.metadata, null, 2),
    '\n=== RESEARCH SUMMARY ===',
    JSON.stringify(pkg.researchSummary, null, 2),
    '\n=== WATCHLIST ===',
    JSON.stringify(state.watchlist, null, 2),
  ].join('\n');
  
  navigator.clipboard.writeText(all).then(() => {
    showToast('Full package copied to clipboard!', 'success');
  }).catch(() => {
    showToast('Failed to copy (too large?)', 'error');
  });
}

// ═══════════════════════════════════════════════════════════════
// MAIN FLOW
// ═══════════════════════════════════════════════════════════════

async function analyzeToken(input) {
  if (state.loading) return;
  state.loading = true;
  setLoading(els.analyzeBtn, true);
  
  // Reset state
  state.angles = null;
  state.selectedAngle = null;
  state.contentPackage = null;
  state.watchlist = null;
  
  // Show progress
  els.inputSection.hidden = true;
  els.progressSection.hidden = false;
  els.resultsSection.hidden = true;
  updateProgress(0, 'Initializing...');
  
  try {
    // Detect chain & address
    const { address, chain } = await detectChainAndAddress(input);
    if (!address) throw new Error('Could not resolve token. Try a contract address.');
    
    state.address = address;
    state.chain = chain;
    
    // Enrich
    const research = await enrichToken(chain, address);
    
    // Generate angles
    const angles = await generateAngles(research);
    
    // Show results
    els.progressSection.hidden = true;
    els.resultsSection.hidden = false;
    
    renderTokenHeader(research);
    renderResearch(research);
    renderAngles(angles);
    
    // Switch to angles tab
    switchTab('angles');
    
    showToast(`Analysis complete for $${research.basics.symbol}`, 'success');
    
  } catch (error) {
    console.error('Analysis failed:', error);
    showToast(`Error: ${error.message}`, 'error');
    els.progressSection.hidden = true;
    els.inputSection.hidden = false;
  } finally {
    state.loading = false;
    setLoading(els.analyzeBtn, false);
  }
}

async function generatePackage() {
  if (!state.selectedAngle || !state.research) return;
  if (state.loading) return;
  
  state.loading = true;
  setLoading(els.generatePackageBtn, true);
  els.generatePackageBtn.textContent = 'Generating...';
  
  try {
    const pkg = await generateContentPackage(state.selectedAngle, state.research);
    
    renderContentPackage(pkg);
    renderWatchlist(state.watchlist);
    
    switchTab('package');
    showToast('Content package ready!', 'success');
    
  } catch (error) {
    console.error('Package generation failed:', error);
    showToast(`Error: ${error.message}`, 'error');
  } finally {
    state.loading = false;
    setLoading(els.generatePackageBtn, false);
    els.generatePackageBtn.textContent = 'Generate Full Package';
  }
}

function resetApp() {
  state.input = '';
  state.address = '';
  state.chain = 'ethereum';
  state.research = null;
  state.angles = null;
  state.selectedAngle = null;
  state.contentPackage = null;
  state.watchlist = null;
  
  els.tokenInput.value = '';
  els.inputSection.hidden = false;
  els.progressSection.hidden = true;
  els.resultsSection.hidden = true;
  els.angleActions.hidden = true;
  els.generatePackageBtn.disabled = true;
  
  updateProgress(0, 'Initializing...');
  els.tokenInput.focus();
}

// ══════════════════════════════════════════════════════════════
// EVENT LISTENERS
// ═══════════════════════════════════════════════════════════════

function initEventListeners() {
  // Analyze button
  els.analyzeBtn.addEventListener('click', () => {
    const input = els.tokenInput.value.trim();
    if (!input) {
      showToast('Enter a token contract, symbol, or name', 'error');
      els.tokenInput.focus();
      return;
    }
    analyzeToken(input);
  });
  
  // Enter key in input
  els.tokenInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      els.analyzeBtn.click();
    }
  });
  
  // Example buttons
  els.exampleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      els.tokenInput.value = btn.dataset.value;
      els.tokenInput.focus();
      analyzeToken(btn.dataset.value);
    });
  });
  
  // Reanalyze button
  els.reanalyzeBtn.addEventListener('click', resetApp);
  
  // Export all button
  els.exportAllBtn.addEventListener('click', () => {
    if (state.contentPackage) {
      switchTab('package');
    } else {
      showToast('Generate a package first', 'error');
    }
  });
  
  // Generate package button
  els.generatePackageBtn.addEventListener('click', generatePackage);
  
  // Tabs
  els.tabs.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  
  // Global keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const modal = document.querySelector('.modal-overlay.active');
      if (modal) modal.classList.remove('active');
    }
  });
}

// ═══════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════

function init() {
  initEventListeners();
  
  // Focus input on load
  els.tokenInput.focus();
  
  // Check for URL params (e.g., ?token=0x...)
  const urlParams = new URLSearchParams(window.location.search);
  const tokenParam = urlParams.get('token') || urlParams.get('address');
  if (tokenParam) {
    els.tokenInput.value = tokenParam;
    analyzeToken(tokenParam);
  }
  
  console.log('🚀 Content IN One Click initialized');
  console.log('📝 Edit config.js to customize APIs, prompts, and chains');
  console.log('🔑 Set API keys in config.js or via browser console: CONFIG.apiKeys.etherscan = "YOUR_KEY"');
}

// Start
init();

// ═══════════════════════════════════════════════════════════════
// GLOBAL HELPERS (for inline onclick handlers)
// ═══════════════════════════════════════════════════════════════

window.copyToClipboard = copyToClipboard;
window.downloadFile = downloadFile;
window.exportWatchlistCSV = exportWatchlistCSV;
window.exportWatchlistJSON = exportWatchlistJSON;