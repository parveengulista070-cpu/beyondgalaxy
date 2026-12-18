# 🏴‍☠️ Blox Fruits Galaxy — Values & Trade Calculator Website

A fast, cosmic-themed web app for Blox Fruits values, 4v4 W/F/L trade calculations (with the 40% in-game Beli check), and live dealer stock synced with your Discord bot.

## Run Locally (Live Synced with Your Discord Bot)
```powershell
cd C:\Users\intel\.gemini\antigravity\scratch\blox-fruits-values-web
npm start
```
Then open **http://localhost:3000** in your browser.

## Free Static Hosting (Vercel / Netlify / Cloudflare Pages)
The `public/` folder is completely self-contained (with `public/data/fruits.json` and `public/assets/`), so you can deploy `public/` directly to any static host. Run `npm run export-data` anytime to refresh `public/data/fruits.json` from the bot.
