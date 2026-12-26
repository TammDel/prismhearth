# Prismhearth

A fast-paced, multi-theme Hearthstone-inspired tactical card battler built to run **100% offline** with single-player AI and instant Wi-Fi LAN 2-player duels via scannable QR code.

## One-Click Launch (No `npm install` Needed!)

Requires only **Node.js (v18+)** installed on your laptop ([nodejs.org](https://nodejs.org)). Everything else—including the frontend, fonts, artwork, and offline WebSocket + QR server (`dist/server.mjs`)—is already bundled inside `dist/`.

- **macOS:** Double-click **`Play Prismhearth.command`** *(first time only: if macOS warns about an unsigned script, right-click → **Open**)*
- **Windows:** Double-click **`Play Prismhearth.bat`** *(you can also right-click → **Send to → Desktop (create shortcut)** for a desktop icon!)*
- **Linux:** Run `./play-prismhearth.sh`

Your default browser opens automatically to Prismhearth, and the server auto-detects your Wi-Fi IP so phones on the same network can scan the in-app QR code to join a LAN duel. Keep the launcher terminal window open while playing, and close it when you're done.

## Features
- **4 Distinct Themed Decks** (20 cards each, balanced out of the box):
  - **Moonbloom Coven** *(Cute/Pretty Witches & Magical Creatures)* — Hero Power: *Starlight Bolt* (Deal 1 damage)
  - **Petalcrown Court** *(Elegant Princesses & Cute Animals)* — Hero Power: *Royal Grace* (Restore 2 Health)
  - **Neon Syndicate** *(Cyberpunk)* — Hero Power: *Netburn* (Deal 2 damage to enemy Hero)
  - **Aegis Vanguard** *(Sci-Fi)* — Hero Power: *Deflector Grid* (Gain 2 Shield)
- **8 Selectable Heroes:** Each faction includes both a **Female** and **Male** Hero portrait you can freely toggle as a cosmetic choice.
- **Split-Theme Battlefield:** Your side of the arena reflects your deck's realm while your opponent's side reflects theirs.
- **Full Core Mechanics:** Mana ramp (1–10), Opening Mulligan + Prism Coin, Taunt, Rush, Charge, Divine Shield, Lifesteal, Deathrattle, On-Play effects, Spells, and **Secrets** (strictly hidden server-side in LAN mode).
- **100% Offline:** All artwork, fonts, Web Audio SFX, and QR code generation are bundled locally with zero external runtime dependencies.

## Development & Rebuilding

```bash
npm install      # Only needed if modifying source code
npm test         # Run engine & AI Vitest suite
npm run build    # Rebuild frontend + standalone dist/server.mjs
npm start        # Run bundled standalone server
```
