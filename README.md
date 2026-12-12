# Content IN One Click

**Token contract → Full content package in one click.**

Built for crypto creators who want to go from "I found a token" to "Video uploaded" in minutes, not hours.

## 🎯 What It Does

Enter any token contract address → Get instantly:

| Output | Description |
|--------|-------------|
| 📊 **Research** | On-chain data, wallet clusters, OSINT, DeFi metrics, narrative tags |
| 🎯 **3 Video Angles** | "Undervalued Gem", "Rug Risk Check", "Tech Innovation" — each with hooks, structure, thumbnail concepts |
| 🎬 **Full Script** | 8-minute TTS-ready script with timestamps, visual cues, CTAs |
| 🎨 **5 Thumbnails** | Canva-ready prompts (cyan #64ffda on navy #0a192f) |
| 📱 **3 Shorts/Reels** | Vertical scripts with hooks, captions, hashtags |
| 🔖 **Metadata Pack** | 5 titles, 15 tags, description, pinned comment, Twitter thread, Telegram blast |
| 👁 **Watchlist** | Top 20 holders + deployer + OSINT wallets → CSV/JSON for Arkham/Rabby import |

## 🚀 Quick Start

### 1. Clone & Deploy to GitHub Pages
```bash
git clone https://github.com/YOUR_USERNAME/content-in-one-click.git
cd content-in-one-click
# Push to GitHub, enable Pages in Settings → Pages → Deploy from main branch
```

### 2. Configure API Keys (Optional but Recommended)
Edit `config.js` and add your free API keys:
```javascript
apiKeys: {
  etherscan: 'YOUR_ETHERSCAN_KEY',     // 5 req/sec free
  bscscan: 'YOUR_BSCSCAN_KEY',         // 5 req/sec free
  polygonscan: 'YOUR_POLYGONSCAN_KEY', // 5 req/sec free
  arbiscan: 'YOUR_ARBISCAN_KEY',       // 5 req/sec free
  optimistic: 'YOUR_OPTIMISTIC_KEY',   // 5 req/sec free
  basescan: 'YOUR_BASESCAN_KEY',       // 5 req/sec free
  avaxscan: 'YOUR_AVAXSCAN_KEY',       // 5 req/sec free
  arkham: 'YOUR_ARKHAM_KEY',           // 100 req/day free
  wolverEye: 'YOUR_WOLVEREYE_KEY',     // Your WolverEye API
}
```

### 3. Customize Prompts (Your Moat)
Edit `PROMPT_TEMPLATES` in `config.js` — this is your secret sauce:
- `angles` — How angles are generated
- `script` — Your exact TTS script format
- `thumbnails` — Your brand style
- `shorts` — Your short-form style
- `metadata` — Your SEO/distribution templates

## 🏗 Architecture

```
index.html          # Single-page app (no build step)
style.css           # WolverEye theme (cyan/navy, Inter font)
app.js              # Main logic (ES modules)
config.js           # APIs, chains, PROMPT_TEMPLATES (edit this!)
data/chains.json    # Chain metadata
assets/             # favicon, og-image, icons
```

**Zero dependencies** — runs entirely in browser, deploys to GitHub Pages free.

## 🔌 Data Sources (All Free Tiers)

| Data | API | Free Limit |
|------|-----|------------|
| Token basics, price, pairs | DexScreener | 300 req/sec |
| Token metadata | CoinGecko | 30 req/min |
| On-chain (supply, holders, deployer) | Etherscan/BscScan/etc | 5 req/sec |
| DeFi TVL, yields | DeFiLlama | Unlimited |
| Wallet labels, entity tags | Arkham | 100 req/day |
| **Username/search OSINT** | **Your WolverEye** | **Unlimited (your server)** |

## 🎨 Customization

### Theme Colors (in `style.css`)
```css
:root {
  --bg: #0a192f;        /* Navy background */
  --accent: #64ffda;    /* WolverEye cyan */
  --card: #112240;      /* Card background */
  --border: #233554;    /* Border color */
}
```

### Add New Chains
Edit `data/chains.json` and `config.js` chains object.

### Modify Prompt Templates
Edit `PROMPT_TEMPLATES` in `config.js` — version control these!

## 📦 Export Formats

- **Script**: `.txt` (TTS-ready)
- **Thumbnails/Shorts/Metadata/Research**: `.json`
- **Watchlist**: `.csv` (Arkham/Rabby compatible) + `.json`
- **Full Package**: Copy all to clipboard (ZIP coming with JSZip)

## 🔑 LLM Integration

**Current (MVP)**: Generates mock angles/packages based on research data.

**To connect real LLM** (Option A — User brings key):
```javascript
// In app.js generateAngles()
const prompt = PROMPT_TEMPLATES.angles.replace('{{RESEARCH_JSON}}', JSON.stringify(research));
navigator.clipboard.writeText(prompt);
showToast('Prompt copied! Paste into ChatGPT/Claude, then paste result back.');
```

**Option B — Your backend** (n8n/Cloudflare Worker → OpenAI):
```javascript
const res = await fetch('https://your-webhook.com/generate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ prompt, research })
});
const angles = await res.json();
```

## 🚀 Deploy Checklist

- [ ] Push to GitHub
- [ ] Enable GitHub Pages (Settings → Pages → main branch)
- [ ] Add custom domain (optional): `content.wolverbot.online`
- [ ] Set API keys in `config.js`
- [ ] Test with `?token=0x1f9840a85d5af5bf1d1762f925bdaddc4201f984` (UNI)
- [ ] Tweet launch thread
- [ ] Add to X bio link

## 💰 Monetization Ideas

| Tier | Price | Features |
|------|-------|----------|
| Free | $0 | 3 analyses/day, client-side LLM, basic export |
| Pro | $19/mo | Unlimited, your LLM key, Notion export, alerts |
| Creator Pack | $97 | 10 done-for-you packages (you run, deliver ZIP) |
| Sponsor | $200/video | "Powered by [Protocol]" badge in research |

## 🤝 Contributing

1. Fork
2. Improve prompts in `config.js` (biggest impact!)
3. Add chain support in `data/chains.json`
4. PR with clear description

## 📄 License

MIT — Use freely, customize wildly, attribute @WOLV090.

---

**Built with ❤️ by [@WOLV090](https://x.com/WOLV090) • Powered by [WolverEye](https://wolverbot.online) OSINT**