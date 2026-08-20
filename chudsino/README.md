# ChudBet 🐱🎰

A fully client-side, no-real-money "slot machine" movie prop app. Fake CHUD COINS, cat-face symbols on the reels, synthesized sound effects and background music, confetti, screen shake, and a jackpot. Installable as a home-screen app (PWA) on your phone.

## What's in here

- `index.html` / `css/style.css` / `js/app.js` — the app
- `js/sound.js` — meme-ish sound effects **and looping background music**, all synthesized with the Web Audio API (no audio files, so no licensing headaches)
- `js/confetti.js` — win celebration confetti
- `assets/cats/*.png` — **placeholder** cat-face symbols (procedurally generated). Swap these for your real cat photos, see below.
- `manifest.json` + `sw.js` — makes it installable/offline as a PWA
- `netlify.toml` — Netlify config (nothing to build, it's static)

## 1. The cat photos

The reels are already wired up to your 7 Chud photos in `assets/cats/`:

| File | Role | Weight | Payout |
|---|---|---|---|
| `wife-beater-chud.png` | most common | 28 | 2x bet |
| `durag-chud.png` | common | 24 | 3x bet |
| `chinese-chud.png` | uncommon | 18 | 6x bet |
| `pimp-chud.png` | uncommon | 14 | 10x bet |
| `genie-chud.png` | rare | 10 | 20x bet |
| `tier-3-wizard-chud.png` | very rare | 5 | 50x bet |
| `perturbed-chud.png` | JACKPOT — ultra rare | 1 | 200x bet |

To swap any photo, just overwrite the file with the same filename — transparent-background PNG cutouts (like these) work great since each symbol renders inside a colored card, not a cropped circle. You can change odds/payouts, add/remove symbols, or edit names by editing the `SYMBOLS` array at the top of `js/app.js` — each entry has a `weight` (higher = more common) and a `mult` (payout multiplier of the bet). If you add or remove a symbol, also update the file list near the top of `sw.js` so it stays cached offline.

## 2. Try it locally

No build step needed. From this folder:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## 3. Deploy to Netlify (easiest way — no account setup beyond Netlify itself)

1. Go to **https://app.netlify.com/drop**
2. Drag the whole `chudsino` folder (or a zip of it) onto the page
3. Netlify gives you a live URL instantly (something like `random-name-123.netlify.app`) — you can rename it in Netlify's site settings to something like `chudsino.netlify.app` if available

(Alternatively, if you use the Netlify CLI: `netlify deploy --prod --dir .` from inside this folder.)

## 4. Install it on your phone like a real app

**iPhone (Safari):** open your Netlify URL → tap the Share icon → "Add to Home Screen". It'll launch full-screen with no browser bar, using the Chudsino icon.

**Android (Chrome):** open your Netlify URL → tap the ⋮ menu → "Add to Home screen" / "Install app".

## Notes

- All balances are stored only in your phone's local browser storage — nothing is sent to a server, there's no backend, no accounts, no real currency anywhere.
- Tap the 🙏 "Claim Chud Bailout" button if you go broke — instantly refills to 1000 coins, no strings, because it's fake.
- Everything is a single static site — safe to re-deploy anytime by dragging the folder to Netlify Drop again after edits.
