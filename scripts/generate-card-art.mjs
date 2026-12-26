import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('public/assets/cards');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Shared faction scenic backdrops with atmospheric lighting & particles
const BACKDROPS = {
  witches: (id, accent = '#f6c978', skyTop = '#181432', skyBot = '#36234e') => `
    <defs>
      <linearGradient id="bg_${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${skyTop}"/>
        <stop offset="65%" stop-color="${skyBot}"/>
        <stop offset="100%" stop-color="#1c1528"/>
      </linearGradient>
      <radialGradient id="glow_${id}" cx="50%" cy="42%" r="52%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.45"/>
        <stop offset="60%" stop-color="#8b62b8" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="#140d21" stop-opacity="0"/>
      </radialGradient>
      <filter id="soft_${id}"><feGaussianBlur stdDeviation="3.5"/></filter>
    </defs>
    <rect width="400" height="300" fill="url(#bg_${id})"/>
    <ellipse cx="200" cy="135" rx="180" ry="125" fill="url(#glow_${id})"/>
    <path d="M0 245 Q90 215 190 236 T400 228 L400 300 L0 300 Z" fill="#171124" opacity="0.9"/>
    <path d="M0 265 Q130 242 260 262 T400 250 L400 300 L0 300 Z" fill="#110c1c"/>
    <g fill="#ffe8a3" opacity="0.85">
      <circle cx="48" cy="42" r="2.2"/><circle cx="348" cy="54" r="2.5"/>
      <circle cx="92" cy="78" r="1.4"/><circle cx="304" cy="36" r="1.6"/>
      <circle cx="66" cy="148" r="1.8"/><circle cx="338" cy="152" r="1.8"/>
      <path d="M325 76 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z" opacity="0.8"/>
      <path d="M62 88 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 z" opacity="0.7"/>
    </g>`,

  princesses: (id, accent = '#ffcfdf', skyTop = '#fce7ef', skyBot = '#f7c5d8') => `
    <defs>
      <linearGradient id="bg_${id}" x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0%" stop-color="${skyTop}"/>
        <stop offset="55%" stop-color="${skyBot}"/>
        <stop offset="100%" stop-color="#d89ab4"/>
      </linearGradient>
      <radialGradient id="glow_${id}" cx="50%" cy="38%" r="55%">
        <stop offset="0%" stop-color="#fffdf5" stop-opacity="0.88"/>
        <stop offset="55%" stop-color="${accent}" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#c97d9d" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="gold_${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff0b3"/>
        <stop offset="50%" stop-color="#e4b357"/>
        <stop offset="100%" stop-color="#b8812d"/>
      </linearGradient>
    </defs>
    <rect width="400" height="300" fill="url(#bg_${id})"/>
    <ellipse cx="200" cy="118" rx="185" ry="130" fill="url(#glow_${id})"/>
    <g opacity="0.28" stroke="#fff7e6" stroke-width="2" fill="none">
      <path d="M40 300 L40 120 Q40 50 110 50 Q180 50 180 120 L180 300"/>
      <path d="M220 300 L220 120 Q220 50 290 50 Q360 50 360 120 L360 300"/>
    </g>
    <path d="M0 245 Q120 222 240 242 T400 232 L400 300 L0 300 Z" fill="#88ad82" opacity="0.5"/>
    <path d="M0 264 Q140 248 280 264 T400 256 L400 300 L0 300 Z" fill="#e9d2d9" opacity="0.85"/>
    <g fill="#fff5f8" opacity="0.85">
      <ellipse cx="64" cy="68" rx="8" ry="4" transform="rotate(-25 64 68)"/>
      <ellipse cx="332" cy="84" rx="7" ry="3.5" transform="rotate(30 332 84)"/>
      <ellipse cx="310" cy="182" rx="6" ry="3" transform="rotate(-18 310 182)"/>
      <ellipse cx="88" cy="196" rx="6" ry="3" transform="rotate(22 88 196)"/>
      <path d="M78 44 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 z" fill="#ffeaa0"/>
      <path d="M336 46 l2.5 7 l7 2.5 l-7 2.5 l-2.5 7 l-2.5 -7 l-7 -2.5 l7 -2.5 z" fill="#ffeaa0"/>
    </g>`,

  cyberpunk: (id, accent = '#22d3ee', accent2 = '#f43f5e') => `
    <defs>
      <linearGradient id="bg_${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#090f1a"/>
        <stop offset="55%" stop-color="#14192e"/>
        <stop offset="100%" stop-color="#1f1028"/>
      </linearGradient>
      <radialGradient id="glow_${id}" cx="50%" cy="46%" r="54%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.42"/>
        <stop offset="60%" stop-color="${accent2}" stop-opacity="0.18"/>
        <stop offset="100%" stop-color="#090f1a" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="400" height="300" fill="url(#bg_${id})"/>
    <g fill="#0e1628">
      <rect x="14" y="74" width="46" height="190"/>
      <rect x="68" y="42" width="52" height="222"/>
      <rect x="282" y="54" width="48" height="210"/>
      <rect x="336" y="88" width="52" height="176"/>
    </g>
    <g opacity="0.65">
      <rect x="26" y="96" width="8" height="22" fill="${accent2}"/>
      <rect x="82" y="68" width="22" height="5" fill="${accent}"/>
      <rect x="82" y="80" width="16" height="5" fill="${accent}"/>
      <rect x="296" y="76" width="18" height="6" fill="${accent2}"/>
      <rect x="348" y="108" width="10" height="28" fill="${accent}"/>
    </g>
    <ellipse cx="200" cy="145" rx="185" ry="125" fill="url(#glow_${id})"/>
    <path d="M0 248 L400 248 L400 300 L0 300 Z" fill="#0b101d"/>
    <line x1="0" y1="248" x2="400" y2="248" stroke="${accent}" stroke-width="2" opacity="0.7"/>
    <g stroke="#7dd3fc" stroke-width="1" opacity="0.22">
      <line x1="40" y1="0" x2="22" y2="90"/><line x1="120" y1="10" x2="100" y2="110"/>
      <line x1="270" y1="0" x2="250" y2="100"/><line x1="360" y1="20" x2="342" y2="120"/>
    </g>`,

  scifi: (id, accent = '#38bdf8', accent2 = '#f59e0b') => `
    <defs>
      <linearGradient id="bg_${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#091526"/>
        <stop offset="52%" stop-color="#132b49"/>
        <stop offset="100%" stop-color="#0a1628"/>
      </linearGradient>
      <radialGradient id="glow_${id}" cx="50%" cy="44%" r="54%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.45"/>
        <stop offset="60%" stop-color="${accent2}" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#091526" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="metal_${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f8fafc"/>
        <stop offset="50%" stop-color="#cbd5e1"/>
        <stop offset="100%" stop-color="#64748b"/>
      </linearGradient>
    </defs>
    <rect width="400" height="300" fill="url(#bg_${id})"/>
    <ellipse cx="200" cy="138" rx="185" ry="128" fill="url(#glow_${id})"/>
    <g fill="#e2e8f0" opacity="0.75">
      <circle cx="42" cy="36" r="1.8"/><circle cx="112" cy="28" r="1.2"/>
      <circle cx="290" cy="40" r="1.8"/><circle cx="358" cy="64" r="1.5"/>
      <circle cx="62" cy="118" r="1.3"/><circle cx="342" cy="140" r="1.2"/>
    </g>
    <circle cx="330" cy="70" r="36" fill="#1e3a5f" opacity="0.55"/>
    <path d="M294 74 Q332 58 366 78" fill="none" stroke="${accent2}" stroke-width="2" opacity="0.55"/>
    <path d="M0 244 L80 226 L320 226 L400 244 L400 300 L0 300 Z" fill="#102036"/>
    <path d="M80 226 L320 226" stroke="${accent}" stroke-width="2" opacity="0.65"/>`,
};

function wrapSvg(content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">${content}</svg>\n`;
}

// Bespoke card art illustrations for all 45 remaining cards
const ART_BUILDERS = {
  // ======================= WITCHES =======================
  witch_dewdrop_sprite: () => BACKDROPS.witches('ds', '#7de2d1', '#152538', '#254252') + `
    <g transform="translate(200,152)">
      <ellipse cx="0" cy="84" rx="58" ry="14" fill="#7de2d1" opacity="0.28"/>
      <!-- translucent fairy wings -->
      <path d="M-12 -10 C-78 -62 -104 4 -42 26 C-88 46 -56 84 -10 34 Z" fill="#b8fff4" opacity="0.52" stroke="#e4fffb" stroke-width="2"/>
      <path d="M12 -10 C78 -62 104 4 42 26 C88 46 56 84 10 34 Z" fill="#b8fff4" opacity="0.52" stroke="#e4fffb" stroke-width="2"/>
      <!-- dewdrop body -->
      <path d="M0 -84 C36 -28 54 14 48 48 C42 74 22 84 0 84 C-22 84 -42 74 -48 48 C-54 14 -36 -28 0 -84 Z" fill="#5fd7cf" stroke="#d8fffb" stroke-width="3"/>
      <path d="M-14 -42 C-28 -10 -34 22 -24 50" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.55"/>
      <!-- leaf crown -->
      <path d="M-24 -36 Q-4 -66 2 -36 Q20 -60 28 -32 Q0 -26 -24 -36 Z" fill="#6cc776" stroke="#c3f7b0" stroke-width="2"/>
      <!-- cute face -->
      <circle cx="-14" cy="14" r="6" fill="#1b263b"/><circle cx="-12" cy="12" r="2.2" fill="#fff"/>
      <circle cx="14" cy="14" r="6" fill="#1b263b"/><circle cx="16" cy="12" r="2.2" fill="#fff"/>
      <ellipse cx="-24" cy="24" rx="6" ry="3.5" fill="#ff9bb3" opacity="0.7"/>
      <ellipse cx="24" cy="24" rx="6" ry="3.5" fill="#ff9bb3" opacity="0.7"/>
      <path d="M-6 24 Q0 31 6 24" fill="none" stroke="#1b263b" stroke-width="2.5" stroke-linecap="round"/>
      <!-- glowing healing orb -->
      <circle cx="0" cy="54" r="14" fill="#fff7c2" opacity="0.9"/>
      <circle cx="0" cy="54" r="20" fill="#a7f3d0" opacity="0.35"/>
    </g>`,

  witch_puddle_familiar: () => BACKDROPS.witches('pf', '#f6c978', '#15122b', '#2c1f4a') + `
    <g transform="translate(200,165)">
      <!-- starry tail -->
      <path d="M46 46 C96 42 108 -18 76 -30 C56 -38 56 -12 72 -8" fill="none" stroke="#251d38" stroke-width="14" stroke-linecap="round"/>
      <path d="M46 46 C96 42 108 -18 76 -30" fill="none" stroke="#624a94" stroke-width="4" stroke-dasharray="4 8" stroke-linecap="round"/>
      <!-- cat body -->
      <ellipse cx="0" cy="36" rx="46" ry="44" fill="#221933" stroke="#533d7d" stroke-width="2.5"/>
      <path d="M-18 18 Q0 42 18 18" fill="#463268" opacity="0.7"/>
      <!-- crescent collar -->
      <path d="M-28 4 Q0 18 28 4" fill="none" stroke="#d97757" stroke-width="6" stroke-linecap="round"/>
      <circle cx="0" cy="16" r="8" fill="#ffd97d"/>
      <circle cx="3" cy="14" r="6" fill="#221933"/>
      <!-- cat head -->
      <circle cx="0" cy="-22" r="38" fill="#251c38" stroke="#5a4387" stroke-width="2.5"/>
      <!-- ears -->
      <polygon points="-32,-42 -26,-78 -4,-54" fill="#251c38" stroke="#5a4387" stroke-width="2"/>
      <polygon points="32,-42 26,-78 4,-54" fill="#251c38" stroke="#5a4387" stroke-width="2"/>
      <polygon points="-26,-48 -23,-68 -11,-54" fill="#d88db0"/>
      <polygon points="26,-48 23,-68 11,-54" fill="#d88db0"/>
      <!-- glowing golden cat eyes -->
      <ellipse cx="-14" cy="-22" rx="9" ry="10" fill="#ffd166"/>
      <ellipse cx="14" cy="-22" rx="9" ry="10" fill="#ffd166"/>
      <ellipse cx="-14" cy="-22" rx="3.5" ry="7.5" fill="#1a1228"/>
      <ellipse cx="14" cy="-22" rx="3.5" ry="7.5" fill="#1a1228"/>
      <circle cx="-17" cy="-25" r="2.5" fill="#fff"/><circle cx="11" cy="-25" r="2.5" fill="#fff"/>
      <polygon points="-4,-10 4,-10 0,-6" fill="#ff9eb5"/>
      <path d="M-8 -4 Q-4 1 0 -5 Q4 1 8 -4" fill="none" stroke="#cdb4db" stroke-width="2" stroke-linecap="round"/>
      <!-- tiny witch hat tilted -->
      <g transform="translate(8,-58) rotate(14)">
        <ellipse cx="0" cy="8" rx="36" ry="9" fill="#3a2563" stroke="#f5cb77" stroke-width="2"/>
        <path d="M-22 6 L-4 -46 L22 6 Z" fill="#462d78" stroke="#f5cb77" stroke-width="2"/>
        <path d="M-16 0 Q0 6 16 0" fill="none" stroke="#f5cb77" stroke-width="5"/>
      </g>
    </g>`,

  witch_moonberry_brew: () => BACKDROPS.witches('mb', '#f472b6', '#1c1230', '#3d1c4a') + `
    <g transform="translate(200,158)">
      <!-- sparkling potion mist -->
      <path d="M-12 -64 C-46 -110 20 -132 0 -92 C34 -128 74 -96 14 -64" fill="none" stroke="#f9a8d4" stroke-width="5" stroke-linecap="round" opacity="0.8"/>
      <circle cx="-46" cy="-86" r="6" fill="#fde68a"/><circle cx="48" cy="-78" r="5" fill="#f9a8d4"/>
      <circle cx="16" cy="-112" r="4" fill="#c4b5fd"/>
      <!-- cork & neck -->
      <rect x="-14" y="-76" width="28" height="22" rx="4" fill="#c68b59" stroke="#7c4d2b" stroke-width="2"/>
      <rect x="-20" y="-58" width="40" height="26" rx="6" fill="#cbd5e1" opacity="0.35" stroke="#e2e8f0" stroke-width="3"/>
      <!-- round flask -->
      <circle cx="0" cy="24" r="68" fill="#2e1a47" opacity="0.65" stroke="#f1f5f9" stroke-width="4"/>
      <!-- glowing berry elixir -->
      <path d="M-60 12 Q-26 2 0 14 T60 12 A62 62 0 1 1 -60 12 Z" fill="#ec4899" opacity="0.88"/>
      <path d="M-54 22 Q-20 12 8 24 T54 20 A54 54 0 1 1 -54 22 Z" fill="#f472b6" opacity="0.55"/>
      <circle cx="-20" cy="42" r="7" fill="#fef08a" opacity="0.9"/>
      <circle cx="18" cy="54" r="5" fill="#fef08a" opacity="0.8"/>
      <circle cx="6" cy="26" r="4" fill="#ffffff" opacity="0.85"/>
      <!-- glass shine + crescent label -->
      <path d="M-42 -8 C-52 12 -52 38 -36 58" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity="0.45"/>
      <path d="M-12 22 C-2 10 12 10 16 24 C6 18 -2 24 -2 34 C-10 34 -16 28 -12 22 Z" fill="#fde68a"/>
    </g>`,

  witch_starlight_apprentice: () => BACKDROPS.witches('sa', '#fcd34d', '#191738', '#332654') + `
    <g transform="translate(200,156)">
      <!-- cloak & body -->
      <path d="M-54 114 L-34 22 L34 22 L54 114 Z" fill="#3b2766" stroke="#f3c669" stroke-width="2.5"/>
      <path d="M-18 22 L0 58 L18 22 Z" fill="#f5e6d3"/>
      <circle cx="0" cy="40" r="6" fill="#f3c669"/>
      <!-- hair back -->
      <path d="M-42 -26 C-56 16 -48 48 -32 58 L32 58 C48 48 56 16 42 -26 Z" fill="#6b3e2e"/>
      <!-- face -->
      <circle cx="0" cy="-12" r="32" fill="#ffe1c9"/>
      <path d="M-32 -22 Q-8 -44 32 -22 Q16 -12 -32 -22 Z" fill="#6b3e2e"/>
      <circle cx="-11" cy="-10" r="4.5" fill="#432818"/><circle cx="-10" cy="-11.5" r="1.6" fill="#fff"/>
      <circle cx="11" cy="-10" r="4.5" fill="#432818"/><circle cx="12" cy="-11.5" r="1.6" fill="#fff"/>
      <ellipse cx="-18" cy="-2" rx="5" ry="2.5" fill="#ff9aa2" opacity="0.65"/>
      <ellipse cx="18" cy="-2" rx="5" ry="2.5" fill="#ff9aa2" opacity="0.65"/>
      <path d="M-5 3 Q0 8 5 3" fill="none" stroke="#8d5524" stroke-width="2" stroke-linecap="round"/>
      <!-- witch hat -->
      <ellipse cx="0" cy="-36" rx="64" ry="16" fill="#2c1d52" stroke="#f5cb77" stroke-width="2.5"/>
      <path d="M-36 -38 C-26 -90 -6 -116 14 -112 C4 -88 26 -62 36 -38 Z" fill="#3a266b" stroke="#f5cb77" stroke-width="2.5"/>
      <path d="M-32 -42 Q0 -34 32 -42" fill="none" stroke="#f5cb77" stroke-width="6"/>
      <!-- glowing wand -->
      <line x1="56" y1="78" x2="92" y2="-18" stroke="#9c6644" stroke-width="6" stroke-linecap="round"/>
      <path d="M92 -38 l7 16 l17 3 l-13 11 l3 17 l-14 -9 l-14 9 l3 -17 l-13 -11 l17 -3 z" fill="#fff3b0" stroke="#f59e0b" stroke-width="2"/>
      <circle cx="92" cy="-18" r="30" fill="#fde047" opacity="0.28"/>
    </g>`,

  witch_mirror_hex: () => BACKDROPS.witches('mh', '#a78bfa', '#14102b', '#2e1e54') + `
    <g transform="translate(200,150)">
      <!-- ornate silver mirror -->
      <ellipse cx="0" cy="0" rx="64" ry="88" fill="#1e1538" stroke="#e2e8f0" stroke-width="10"/>
      <ellipse cx="0" cy="0" rx="56" ry="80" fill="#6366f1" opacity="0.35"/>
      <ellipse cx="0" cy="0" rx="54" ry="78" fill="none" stroke="#fcd34d" stroke-width="2.5" stroke-dasharray="6 4"/>
      <!-- swirling mirror vortex & lightning reflection -->
      <path d="M-24 -52 L16 -8 L-10 4 L28 56" fill="none" stroke="#fef08a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M-24 -52 L16 -8 L-10 4 L28 56" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- ornate crown top & handle -->
      <path d="M-28 -88 Q0 -116 28 -88 Q0 -96 -28 -88 Z" fill="#fcd34d"/>
      <circle cx="0" cy="-98" r="8" fill="#c084fc" stroke="#fef08a" stroke-width="2"/>
      <rect x="-10" y="84" width="20" height="44" rx="8" fill="#cbd5e1" stroke="#64748b" stroke-width="2"/>
      <!-- arcane runes orbiting -->
      <circle cx="-86" cy="-24" r="10" fill="none" stroke="#fde68a" stroke-width="2.5"/>
      <circle cx="88" cy="24" r="12" fill="none" stroke="#c084fc" stroke-width="2.5"/>
    </g>`,

  witch_ward: () => BACKDROPS.witches('ww', '#c084fc', '#141029', '#2b1c48') + `
    <g transform="translate(200,150)">
      <!-- luminous ward dome -->
      <circle cx="0" cy="6" r="94" fill="#7c3aed" opacity="0.22" stroke="#e9d5ff" stroke-width="3"/>
      <circle cx="0" cy="6" r="76" fill="none" stroke="#fcd34d" stroke-width="2.5" stroke-dasharray="10 6"/>
      <polygon points="0,-78 68,42 -68,42" fill="none" stroke="#f5d0fe" stroke-width="2.5" opacity="0.75"/>
      <polygon points="0,84 68,-36 -68,-36" fill="none" stroke="#f5d0fe" stroke-width="2.5" opacity="0.75"/>
      <!-- glowing crescent core -->
      <circle cx="0" cy="6" r="34" fill="#fde68a"/>
      <circle cx="14" cy="-2" r="28" fill="#291a45"/>
      <path d="M18 -14 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 z" fill="#ffffff"/>
    </g>`,

  witch_broomstick_courier: () => BACKDROPS.witches('bc', '#fbbf24', '#161636', '#2f2454') + `
    <g transform="translate(200,154)">
      <!-- speed stardust trail -->
      <path d="M-190 36 Q-90 12 30 -16" fill="none" stroke="#fde68a" stroke-width="10" opacity="0.35" stroke-linecap="round"/>
      <path d="M-170 52 Q-80 28 20 0" fill="none" stroke="#f472b6" stroke-width="6" opacity="0.35" stroke-linecap="round"/>
      <!-- broomstick -->
      <line x1="-110" y1="36" x2="112" y2="-30" stroke="#9c6644" stroke-width="10" stroke-linecap="round"/>
      <path d="M-92 32 L-148 16 L-136 44 L-152 62 L-88 46 Z" fill="#e9c46a" stroke="#b07d32" stroke-width="2"/>
      <!-- ribbon -->
      <rect x="-92" y="24" width="12" height="24" rx="4" transform="rotate(-16 -86 36)" fill="#ec4899"/>
      <!-- witch riding silhouette -->
      <path d="M-10 2 L24 -48 L48 -4 L-6 12 Z" fill="#432874" stroke="#f5cb77" stroke-width="2"/>
      <circle cx="14" cy="-58" r="20" fill="#ffe1c9"/>
      <ellipse cx="14" cy="-74" rx="40" ry="10" transform="rotate(-14 14 -74)" fill="#2c1d52" stroke="#f5cb77" stroke-width="2"/>
      <path d="M-8 -76 L-36 -116 L32 -84 Z" fill="#3d2770" stroke="#f5cb77" stroke-width="2"/>
      <!-- hanging potion satchel -->
      <circle cx="76" cy="4" r="16" fill="#7de2d1" stroke="#fff" stroke-width="2.5"/>
      <line x1="76" y1="-18" x2="76" y2="-10" stroke="#fcd34d" stroke-width="4"/>
    </g>`,

  witch_lantern_moth: () => BACKDROPS.witches('lm', '#a7f3d0', '#121b2e', '#1e3545') + `
    <g transform="translate(200,152)">
      <!-- giant pastel luna moth wings -->
      <path d="M-8 -16 C-62 -92 -148 -58 -134 10 C-122 52 -58 44 -10 22 Z" fill="#a7f3d0" stroke="#ecfdf5" stroke-width="3"/>
      <path d="M8 -16 C62 -92 148 -58 134 10 C122 52 58 44 10 22 Z" fill="#a7f3d0" stroke="#ecfdf5" stroke-width="3"/>
      <path d="M-10 18 C-78 36 -94 86 -54 108 C-40 94 -28 64 -8 42 Z" fill="#6ee7b7" stroke="#d1fae5" stroke-width="2.5"/>
      <path d="M10 18 C78 36 94 86 54 108 C40 94 28 64 8 42 Z" fill="#6ee7b7" stroke="#d1fae5" stroke-width="2.5"/>
      <!-- golden moon spots on wings -->
      <circle cx="-74" cy="-16" r="18" fill="#fef08a" stroke="#f59e0b" stroke-width="2.5"/>
      <circle cx="74" cy="-16" r="18" fill="#fef08a" stroke="#f59e0b" stroke-width="2.5"/>
      <circle cx="-74" cy="-16" r="9" fill="#34d399"/>
      <circle cx="74" cy="-16" r="9" fill="#34d399"/>
      <!-- fuzzy cream body -->
      <ellipse cx="0" cy="8" rx="18" ry="42" fill="#fffbeb" stroke="#fcd34d" stroke-width="2"/>
      <circle cx="0" cy="-34" r="16" fill="#fffbeb"/>
      <circle cx="-6" cy="-36" r="4" fill="#1e293b"/><circle cx="6" cy="-36" r="4" fill="#1e293b"/>
      <!-- feathery antennae -->
      <path d="M-8 -48 Q-28 -78 -44 -70" fill="none" stroke="#fde68a" stroke-width="4" stroke-linecap="round"/>
      <path d="M8 -48 Q28 -78 44 -70" fill="none" stroke="#fde68a" stroke-width="4" stroke-linecap="round"/>
      <!-- tiny glowing lantern held below -->
      <rect x="-12" y="54" width="24" height="30" rx="5" fill="#fef08a" stroke="#b45309" stroke-width="3"/>
      <circle cx="0" cy="69" r="24" fill="#fde047" opacity="0.32"/>
    </g>`,

  witch_cauldron_nova: () => BACKDROPS.witches('cn', '#c084fc', '#180e2e', '#3c1859') + `
    <g transform="translate(200,175)">
      <!-- cosmic eruption rays -->
      <path d="M0 -42 L-96 -140 L-24 -68 L0 -158 L24 -68 L96 -140 L40 -42 Z" fill="#f0abfc" opacity="0.72"/>
      <path d="M0 -42 L-56 -120 L0 -142 L56 -120 Z" fill="#fef08a" opacity="0.88"/>
      <!-- bubbling potion froth -->
      <circle cx="-38" cy="-42" r="22" fill="#c084fc"/>
      <circle cx="0" cy="-52" r="28" fill="#e879f9"/>
      <circle cx="38" cy="-40" r="22" fill="#a855f7"/>
      <circle cx="-14" cy="-76" r="12" fill="#fef08a"/>
      <circle cx="28" cy="-84" r="9" fill="#67e8f9"/>
      <!-- iron cauldron -->
      <ellipse cx="0" cy="-26" rx="74" ry="18" fill="#1f1a2e" stroke="#64748b" stroke-width="4"/>
      <path d="M-66 -24 C-78 46 -48 82 0 82 C48 82 78 46 66 -24 Z" fill="#272038" stroke="#475569" stroke-width="3"/>
      <!-- glowing golden rune on cauldron -->
      <path d="M-16 20 L0 -2 L16 20 L0 42 Z" fill="none" stroke="#fde047" stroke-width="3"/>
      <circle cx="0" cy="20" r="6" fill="#fde047"/>
    </g>`,

  witch_coven_enchantress: () => BACKDROPS.witches('ce', '#f59e0b', '#1a1033', '#3f1d5e') + `
    <g transform="translate(200,152)">
      <!-- golden halo behind legendary witch -->
      <circle cx="0" cy="-22" r="76" fill="none" stroke="#fcd34d" stroke-width="3" stroke-dasharray="10 6"/>
      <circle cx="0" cy="-22" r="62" fill="#fcd34d" opacity="0.16"/>
      <!-- ornate gown -->
      <path d="M-66 122 L-38 14 L38 14 L66 122 Z" fill="#2d174d" stroke="#f5cb77" stroke-width="3"/>
      <path d="M-24 18 L0 84 L24 18 Z" fill="#581c87" stroke="#f5cb77" stroke-width="2"/>
      <!-- hair & face -->
      <path d="M-46 -32 C-66 24 -52 72 -32 82 L32 82 C52 72 66 24 46 -32 Z" fill="#e9d5ff"/>
      <circle cx="0" cy="-16" r="30" fill="#ffe6d5"/>
      <circle cx="-10" cy="-14" r="4" fill="#581c87"/><circle cx="10" cy="-14" r="4" fill="#581c87"/>
      <path d="M-5 -2 Q0 3 5 -2" fill="none" stroke="#9d174d" stroke-width="2" stroke-linecap="round"/>
      <!-- grand crescent witch hat -->
      <ellipse cx="0" cy="-40" rx="76" ry="18" fill="#1e1038" stroke="#fcd34d" stroke-width="3"/>
      <path d="M-40 -42 C-24 -102 6 -124 28 -112 C12 -86 30 -64 40 -42 Z" fill="#31165c" stroke="#fcd34d" stroke-width="3"/>
      <circle cx="0" cy="-54" r="11" fill="#fde047"/><circle cx="4" cy="-56" r="8" fill="#31165c"/>
      <!-- floating spellbook -->
      <g transform="translate(76,34) rotate(-12)">
        <path d="M-30 -12 Q-14 -24 0 -10 Q14 -24 30 -12 L26 22 Q12 12 0 24 Q-12 12 -26 22 Z" fill="#fef3c7" stroke="#b45309" stroke-width="3"/>
        <circle cx="0" cy="-22" r="12" fill="#f472b6" opacity="0.8"/>
      </g>
    </g>`,

  witch_lunar_dragon: () => BACKDROPS.witches('ld', '#93c5fd', '#0d102b', '#271e52') + `
    <g transform="translate(200,152)">
      <!-- full glowing silver moon -->
      <circle cx="0" cy="-12" r="84" fill="#e0f2fe" opacity="0.22"/>
      <circle cx="0" cy="-12" r="64" fill="#f0f9ff" opacity="0.85"/>
      <!-- dragon celestial wings -->
      <path d="M-12 4 C-78 -72 -162 -46 -156 20 C-118 8 -88 32 -66 56 C-42 30 -24 30 -12 4 Z" fill="#4f46e5" stroke="#c7d2fe" stroke-width="3"/>
      <path d="M12 4 C78 -72 162 -46 156 20 C118 8 88 32 66 56 C42 30 24 30 12 4 Z" fill="#4f46e5" stroke="#c7d2fe" stroke-width="3"/>
      <!-- sinuous lunar dragon body -->
      <path d="M-68 74 C-40 112 48 112 76 62 C92 32 48 6 12 -14 C-14 -28 -8 -66 16 -76" fill="none" stroke="#312e81" stroke-width="26" stroke-linecap="round"/>
      <path d="M-68 74 C-40 112 48 112 76 62 C92 32 48 6 12 -14 C-14 -28 -8 -66 16 -76" fill="none" stroke="#a5b4fc" stroke-width="10" stroke-linecap="round"/>
      <!-- dragon head & golden horns -->
      <path d="M-4 -86 L28 -96 L46 -72 L16 -58 L-6 -68 Z" fill="#3730a3" stroke="#e0e7ff" stroke-width="2.5"/>
      <path d="M2 -86 L-22 -118 L12 -92" fill="#fde68a"/>
      <path d="M18 -92 L10 -124 L28 -94" fill="#fde68a"/>
      <circle cx="22" cy="-78" r="5" fill="#fef08a"/>
      <!-- constellation sparkles -->
      <g fill="#fef08a">
        <circle cx="-96" cy="-12" r="3"/><circle cx="-118" cy="4" r="2.5"/>
        <circle cx="96" cy="-12" r="3"/><circle cx="118" cy="4" r="2.5"/>
      </g>
    </g>`,

  token_moon_imp: () => BACKDROPS.witches('mi', '#c4b5fd', '#171130', '#312054') + `
    <g transform="translate(200,162)">
      <!-- cute bat/fairy wings -->
      <path d="M-24 -8 C-78 -44 -94 12 -52 24 C-38 14 -30 16 -24 -8 Z" fill="#7c3aed" stroke="#ddd6fe" stroke-width="2"/>
      <path d="M24 -8 C78 -44 94 12 52 24 C38 14 30 16 24 -8 Z" fill="#7c3aed" stroke="#ddd6fe" stroke-width="2"/>
      <!-- fuzzy round body -->
      <ellipse cx="0" cy="12" rx="44" ry="48" fill="#4c1d95" stroke="#c4b5fd" stroke-width="3"/>
      <!-- big cute pointy ears -->
      <polygon points="-32,-22 -64,-54 -14,-36" fill="#4c1d95" stroke="#c4b5fd" stroke-width="2"/>
      <polygon points="32,-22 64,-54 14,-36" fill="#4c1d95" stroke="#c4b5fd" stroke-width="2"/>
      <!-- glowing golden eyes -->
      <circle cx="-15" cy="-6" r="9" fill="#fde047"/><circle cx="-14" cy="-7" r="4" fill="#1e1b4b"/>
      <circle cx="15" cy="-6" r="9" fill="#fde047"/><circle cx="16" cy="-7" r="4" fill="#1e1b4b"/>
      <path d="M-10 12 Q0 22 10 12" fill="none" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/>
      <!-- glowing shield pebble -->
      <path d="M-26 30 L26 30 L20 68 L0 80 L-20 68 Z" fill="#a78bfa" stroke="#fef08a" stroke-width="3"/>
      <circle cx="0" cy="50" r="9" fill="#fef08a"/><circle cx="3" cy="48" r="7" fill="#a78bfa"/>
    </g>`,

  // ======================= PRINCESSES =======================
  princess_teacup_bunny: () => BACKDROPS.princesses('tb', '#ffd6e5') + `
    <g transform="translate(200,164)">
      <!-- saucer -->
      <ellipse cx="0" cy="72" rx="84" ry="18" fill="#fff8f9" stroke="#e4b357" stroke-width="3"/>
      <!-- bunny ears -->
      <ellipse cx="-24" cy="-72" rx="14" ry="42" transform="rotate(-14 -24 -72)" fill="#fffdfd" stroke="#e5c5cf" stroke-width="2.5"/>
      <ellipse cx="-24" cy="-72" rx="7" ry="28" transform="rotate(-14 -24 -72)" fill="#ffb7cc"/>
      <ellipse cx="24" cy="-72" rx="14" ry="42" transform="rotate(14 24 -72)" fill="#fffdfd" stroke="#e5c5cf" stroke-width="2.5"/>
      <ellipse cx="24" cy="-72" rx="7" ry="28" transform="rotate(14 24 -72)" fill="#ffb7cc"/>
      <!-- bunny head & paws -->
      <circle cx="0" cy="-22" r="38" fill="#ffffff" stroke="#e5c5cf" stroke-width="2.5"/>
      <circle cx="-14" cy="-24" r="5" fill="#3b2833"/><circle cx="-12.5" cy="-25.5" r="1.8" fill="#fff"/>
      <circle cx="14" cy="-24" r="5" fill="#3b2833"/><circle cx="15.5" cy="-25.5" r="1.8" fill="#fff"/>
      <ellipse cx="-22" cy="-14" rx="6" ry="3.5" fill="#ff9eb5" opacity="0.7"/>
      <ellipse cx="22" cy="-14" rx="6" ry="3.5" fill="#ff9eb5" opacity="0.7"/>
      <polygon points="-4,-15 4,-15 0,-11" fill="#ff8fab"/>
      <!-- tiny golden crown -->
      <polygon points="-14,-56 -10,-72 0,-62 10,-72 14,-56" fill="#f6c453" stroke="#b8812d" stroke-width="2"/>
      <!-- porcelain teacup -->
      <path d="M58 6 C88 6 92 48 52 50" fill="none" stroke="#e4b357" stroke-width="8" stroke-linecap="round"/>
      <path d="M-64 2 L64 2 C60 54 38 72 0 72 C-38 72 -60 54 -64 2 Z" fill="#fff5f8" stroke="#e4b357" stroke-width="3.5"/>
      <path d="M-60 12 L60 12" stroke="#f48fb1" stroke-width="4"/>
      <circle cx="0" cy="38" r="12" fill="#f48fb1" opacity="0.65"/>
      <circle cx="-26" cy="34" r="7" fill="#f8bbd0"/><circle cx="26" cy="34" r="7" fill="#f8bbd0"/>
      <!-- paws peeking over rim -->
      <ellipse cx="-28" cy="4" rx="12" ry="8" fill="#fff" stroke="#e5c5cf" stroke-width="2"/>
      <ellipse cx="28" cy="4" rx="12" ry="8" fill="#fff" stroke="#e5c5cf" stroke-width="2"/>
    </g>`,

  princess_songbird_herald: () => BACKDROPS.princesses('sh', '#bae6fd', '#eef9ff', '#f9d6e4') + `
    <g transform="translate(200,152)">
      <!-- musical sparkle notes -->
      <circle cx="-86" cy="-54" r="6" fill="#f59e0b"/><path d="M-80 -54 L-80 -82 L-64 -76" fill="none" stroke="#f59e0b" stroke-width="3"/>
      <circle cx="88" cy="-46" r="5" fill="#ec4899"/><path d="M93 -46 L93 -70 L106 -64" fill="none" stroke="#ec4899" stroke-width="3"/>
      <!-- pastel bluebird wings -->
      <path d="M-12 -6 C-76 -66 -124 -30 -92 18 C-62 34 -26 24 -12 -6 Z" fill="#7dd3fc" stroke="#e0f2fe" stroke-width="3"/>
      <path d="M18 -14 C72 -74 122 -42 96 6 C68 24 32 16 18 -14 Z" fill="#38bdf8" stroke="#e0f2fe" stroke-width="3"/>
      <!-- plump songbird body -->
      <ellipse cx="0" cy="8" rx="44" ry="36" fill="#60a5fa" stroke="#dbeafe" stroke-width="2.5"/>
      <ellipse cx="6" cy="20" rx="28" ry="20" fill="#fffbeb"/>
      <!-- head & crown -->
      <circle cx="26" cy="-22" r="24" fill="#60a5fa"/>
      <circle cx="34" cy="-26" r="4.5" fill="#1e293b"/><circle cx="35.5" cy="-27.5" r="1.6" fill="#fff"/>
      <polygon points="48,-22 66,-16 48,-10" fill="#fbbf24"/>
      <polygon points="16,-44 20,-56 26,-48 32,-56 36,-44" fill="#f6c453"/>
      <!-- ribbon scroll held in feet -->
      <path d="M-38 56 Q0 40 44 58 L38 80 Q0 64 -44 78 Z" fill="#fffbeb" stroke="#e4b357" stroke-width="3"/>
      <circle cx="0" cy="60" r="8" fill="#f43f5e"/>
    </g>`,

  princess_royal_decree: () => BACKDROPS.princesses('rd', '#fef08a') + `
    <g transform="translate(200,150)">
      <!-- radiant aura -->
      <circle cx="0" cy="0" r="96" fill="#fffbeb" opacity="0.45"/>
      <!-- ornate scroll -->
      <rect x="-78" y="-82" width="156" height="164" rx="14" fill="#fffdf5" stroke="#d9a648" stroke-width="5"/>
      <rect x="-90" y="-92" width="180" height="24" rx="12" fill="#f3c969" stroke="#a87624" stroke-width="3"/>
      <rect x="-90" y="68" width="180" height="24" rx="12" fill="#f3c969" stroke="#a87624" stroke-width="3"/>
      <!-- gilded decree lines & crown emblem -->
      <polygon points="-24,-40 -16,-60 0,-46 16,-60 24,-40" fill="#e4b357" stroke="#a87624" stroke-width="2"/>
      <line x1="-46" y1="-16" x2="46" y2="-16" stroke="#d9a648" stroke-width="4" stroke-linecap="round"/>
      <line x1="-36" y1="2" x2="36" y2="2" stroke="#e5c17b" stroke-width="3.5" stroke-linecap="round"/>
      <!-- pink wax seal & ribbons -->
      <polygon points="-14,34 -26,74 -6,64" fill="#ec4899"/>
      <polygon points="14,34 26,74 6,64" fill="#ec4899"/>
      <circle cx="0" cy="34" r="24" fill="#f43f5e" stroke="#fda4af" stroke-width="3"/>
      <circle cx="0" cy="34" r="14" fill="none" stroke="#ffe4e6" stroke-width="2"/>
    </g>`,

  princess_velvet_fawn: () => BACKDROPS.princesses('vf', '#fde68a', '#fdf2f8', '#f5c7d7') + `
    <g transform="translate(200,162)">
      <!-- graceful fawn body -->
      <ellipse cx="-8" cy="32" rx="52" ry="34" fill="#d99b66" stroke="#a96d3c" stroke-width="2.5"/>
      <ellipse cx="-8" cy="44" rx="34" ry="18" fill="#fcecd9"/>
      <!-- cute white fawn spots -->
      <circle cx="-30" cy="18" r="5" fill="#fff8eb"/><circle cx="-12" cy="12" r="4" fill="#fff8eb"/>
      <circle cx="8" cy="18" r="5" fill="#fff8eb"/><circle cx="-22" cy="30" r="3.5" fill="#fff8eb"/>
      <!-- legs -->
      <rect x="-42" y="54" width="12" height="44" rx="6" fill="#c78852"/>
      <rect x="22" y="54" width="12" height="44" rx="6" fill="#c78852"/>
      <!-- neck & head -->
      <path d="M18 14 L30 -44 L50 -38 L40 20 Z" fill="#d99b66"/>
      <ellipse cx="42" cy="-44" rx="28" ry="24" fill="#e0a470" stroke="#a96d3c" stroke-width="2"/>
      <!-- ears -->
      <ellipse cx="20" cy="-68" rx="9" ry="22" transform="rotate(-32 20 -68)" fill="#d99b66" stroke="#a96d3c" stroke-width="2"/>
      <ellipse cx="62" cy="-68" rx="9" ry="22" transform="rotate(32 62 -68)" fill="#d99b66" stroke="#a96d3c" stroke-width="2"/>
      <!-- big gentle eyes -->
      <circle cx="34" cy="-46" r="5.5" fill="#2d1e17"/><circle cx="36" cy="-48" r="2" fill="#fff"/>
      <circle cx="54" cy="-46" r="5.5" fill="#2d1e17"/><circle cx="56" cy="-48" r="2" fill="#fff"/>
      <ellipse cx="46" cy="-34" rx="5" ry="3.5" fill="#4a2c20"/>
      <!-- flower wreath crown -->
      <circle cx="30" cy="-64" r="8" fill="#f472b6"/><circle cx="44" cy="-68" r="9" fill="#fde047"/><circle cx="56" cy="-62" r="8" fill="#fb7185"/>
      <!-- healing heart glow -->
      <path d="M-74 -34 C-74 -52 -50 -52 -50 -34 C-50 -16 -74 -2 -74 -2 C-74 -2 -98 -16 -98 -34 C-98 -52 -74 -52 -74 -34 Z" fill="#fb7185" opacity="0.82"/>
    </g>`,

  princess_royal_bodyguard: () => BACKDROPS.princesses('rb', '#fde68a') + `
    <g transform="translate(200,152)">
      <!-- gleaming golden royal kite shield -->
      <path d="M-70 -78 L70 -78 L66 12 C62 58 28 84 0 98 C-28 84 -62 58 -66 12 Z" fill="#fff8eb" stroke="#d9a648" stroke-width="9"/>
      <path d="M-54 -62 L54 -62 L50 8 C46 46 20 68 0 80 C-20 68 -46 46 -50 8 Z" fill="#f472b6" opacity="0.85"/>
      <!-- golden rose & paw emblem -->
      <circle cx="0" cy="4" r="20" fill="#fef08a"/>
      <circle cx="-18" cy="-22" r="10" fill="#fef08a"/><circle cx="0" cy="-30" r="10" fill="#fef08a"/><circle cx="18" cy="-22" r="10" fill="#fef08a"/>
      <!-- crossed tiny swords behind -->
      <line x1="-98" y1="-88" x2="98" y2="88" stroke="#e2e8f0" stroke-width="8" opacity="0.5"/>
      <line x1="98" y1="-88" x2="-98" y2="88" stroke="#e2e8f0" stroke-width="8" opacity="0.5"/>
    </g>`,

  princess_rosegarden_blessing: () => BACKDROPS.princesses('rg', '#fbcfe8') + `
    <g transform="translate(200,150)">
      <!-- blooming magic rose wreath -->
      <circle cx="0" cy="0" r="82" fill="none" stroke="#6cc776" stroke-width="10" opacity="0.75"/>
      <circle cx="0" cy="0" r="68" fill="#fff5f8" opacity="0.7" stroke="#f6c453" stroke-width="3"/>
      <!-- central luminous rose -->
      <circle cx="0" cy="0" r="42" fill="#f472b6"/>
      <circle cx="-14" cy="-10" r="22" fill="#fb7185"/>
      <circle cx="14" cy="-10" r="22" fill="#fb7185"/>
      <circle cx="0" cy="12" r="22" fill="#fda4af"/>
      <circle cx="0" cy="0" r="16" fill="#ffe4e6"/>
      <path d="M-8 0 Q0 -12 8 0 Q0 10 -8 0 Z" fill="#f43f5e"/>
      <!-- golden sparkles around -->
      <path d="M0 -106 l4 12 l12 4 l-12 4 l-4 12 l-4 -12 l-12 -4 l12 -4 z" fill="#fde047"/>
      <path d="M92 0 l3 9 l9 3 l-9 3 l-3 9 l-3 -9 l-9 -3 l9 -3 z" fill="#fde047"/>
      <path d="M-92 0 l3 9 l9 3 l-9 3 l-3 9 l-3 -9 l-9 -3 l9 -3 z" fill="#fde047"/>
    </g>`,

  princess_corgi_knight: () => BACKDROPS.princesses('ck', '#fde68a') + `
    <g transform="translate(200,162)">
      <!-- royal pink cape -->
      <path d="M-46 -4 L-82 76 L82 76 L46 -4 Z" fill="#ec4899" stroke="#f6c453" stroke-width="3"/>
      <!-- armored golden torso -->
      <rect x="-42" y="2" width="84" height="70" rx="26" fill="#f5d07a" stroke="#a87624" stroke-width="3.5"/>
      <path d="M-24 18 L24 18 L18 54 L0 64 L-18 54 Z" fill="#fff8eb" stroke="#d9a648" stroke-width="2.5"/>
      <!-- corgi ears -->
      <polygon points="-44,-34 -56,-88 -12,-54" fill="#e59a4b" stroke="#9c5c22" stroke-width="2.5"/>
      <polygon points="44,-34 56,-88 12,-54" fill="#e59a4b" stroke="#9c5c22" stroke-width="2.5"/>
      <polygon points="-42,-42 -48,-72 -22,-54" fill="#ffc4d6"/>
      <polygon points="42,-42 48,-72 22,-54" fill="#ffc4d6"/>
      <!-- corgi head -->
      <ellipse cx="0" cy="-24" rx="46" ry="38" fill="#eb9f52" stroke="#9c5c22" stroke-width="2.5"/>
      <ellipse cx="0" cy="-10" rx="28" ry="22" fill="#ffffff"/>
      <path d="M-8 -44 L8 -44 L6 -18 L-6 -18 Z" fill="#ffffff"/>
      <circle cx="-18" cy="-28" r="5.5" fill="#2b1b12"/><circle cx="-16" cy="-30" r="2" fill="#fff"/>
      <circle cx="18" cy="-28" r="5.5" fill="#2b1b12"/><circle cx="20" cy="-30" r="2" fill="#fff"/>
      <ellipse cx="0" cy="-16" rx="7" ry="5" fill="#2b1b12"/>
      <path d="M-8 -8 Q0 -1 8 -8" fill="none" stroke="#2b1b12" stroke-width="2.5" stroke-linecap="round"/>
      <!-- tiny gleaming helm crest & shield -->
      <polygon points="-16,-58 -8,-74 0,-64 8,-74 16,-58" fill="#fef08a" stroke="#b45309" stroke-width="2"/>
      <line x1="68" y1="54" x2="88" y2="-36" stroke="#e2e8f0" stroke-width="8" stroke-linecap="round"/>
      <line x1="56" y1="32" x2="86" y2="38" stroke="#f59e0b" stroke-width="6" stroke-linecap="round"/>
    </g>`,

  princess_swan_maiden: () => BACKDROPS.princesses('sm', '#e0f2fe', '#f0f9ff', '#fbd5e5') + `
    <g transform="translate(200,156)">
      <!-- graceful swan wings halo -->
      <path d="M-12 6 C-92 -68 -138 -20 -106 38 C-84 62 -36 52 -12 34 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>
      <path d="M12 6 C92 -68 138 -20 106 38 C84 62 36 52 12 34 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>
      <!-- silk gown -->
      <path d="M-54 114 L-26 16 L26 16 L54 114 Z" fill="#fff8fb" stroke="#e4b357" stroke-width="3"/>
      <path d="M-24 18 Q0 38 24 18 L34 114 L-34 114 Z" fill="#fbcfe8" opacity="0.65"/>
      <!-- head & feathered tiara -->
      <circle cx="0" cy="-18" r="28" fill="#ffe8db"/>
      <path d="M-32 -20 C-36 -56 36 -56 32 -20 C24 -36 -24 -36 -32 -20 Z" fill="#f5d08a"/>
      <circle cx="-9" cy="-16" r="3.8" fill="#334155"/><circle cx="9" cy="-16" r="3.8" fill="#334155"/>
      <path d="M-5 -4 Q0 1 5 -4" fill="none" stroke="#db2777" stroke-width="2" stroke-linecap="round"/>
      <polygon points="-18,-44 -8,-66 0,-52 8,-66 18,-44" fill="#fef08a" stroke="#d9a648" stroke-width="2"/>
      <!-- divine shield bubble -->
      <circle cx="0" cy="4" r="96" fill="none" stroke="#fde047" stroke-width="4" opacity="0.72"/>
    </g>`,

  princess_blossom_banquet: () => BACKDROPS.princesses('bb', '#fde68a') + `
    <g transform="translate(200,162)">
      <!-- ornate tiered cake stand -->
      <rect x="-10" y="34" width="20" height="44" fill="#f3c969"/>
      <ellipse cx="0" cy="78" rx="48" ry="12" fill="#e4b357"/>
      <ellipse cx="0" cy="36" rx="88" ry="18" fill="#fffdf7" stroke="#d9a648" stroke-width="3"/>
      <!-- royal blossom cake & macarons -->
      <rect x="-56" y="-12" width="112" height="46" rx="10" fill="#fff1f5" stroke="#f9a8d4" stroke-width="3"/>
      <path d="M-56 -2 Q-42 14 -28 -2 T0 -2 T28 -2 T56 -2" fill="none" stroke="#f472b6" stroke-width="8" stroke-linecap="round"/>
      <rect x="-36" y="-48" width="72" height="36" rx="8" fill="#ffe4ec" stroke="#f472b6" stroke-width="2.5"/>
      <!-- strawberry & rose toppers -->
      <circle cx="0" cy="-58" r="14" fill="#fb7185"/><circle cx="-18" cy="-52" r="9" fill="#fde047"/><circle cx="18" cy="-52" r="9" fill="#86efac"/>
      <!-- side macarons -->
      <ellipse cx="-78" cy="24" rx="16" ry="9" fill="#f9a8d4" stroke="#ec4899" stroke-width="2"/>
      <ellipse cx="78" cy="24" rx="16" ry="9" fill="#bae6fd" stroke="#38bdf8" stroke-width="2"/>
      <!-- golden sparkle aura -->
      <path d="M-82 -56 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 z" fill="#fde047"/>
      <path d="M84 -50 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 z" fill="#fde047"/>
    </g>`,

  princess_duchess_melody: () => BACKDROPS.princesses('dm', '#f9a8d4') + `
    <g transform="translate(200,156)">
      <!-- regal halo -->
      <circle cx="0" cy="-16" r="82" fill="none" stroke="#f6c453" stroke-width="3.5" stroke-dasharray="10 6"/>
      <!-- ballgown & ruff collar -->
      <path d="M-74 118 L-32 14 L32 14 L74 118 Z" fill="#f472b6" stroke="#fde047" stroke-width="3.5"/>
      <path d="M-32 18 L0 118 L32 18 Z" fill="#fff1f5"/>
      <!-- curly hair & graceful portrait -->
      <circle cx="-32" cy="-8" r="20" fill="#854d27"/><circle cx="32" cy="-8" r="20" fill="#854d27"/>
      <circle cx="0" cy="-22" r="30" fill="#ffe4d6"/>
      <path d="M-30 -28 Q0 -58 30 -28" fill="#854d27"/>
      <circle cx="-10" cy="-20" r="4" fill="#3f2718"/><circle cx="10" cy="-20" r="4" fill="#3f2718"/>
      <path d="M-5 -8 Q0 -2 5 -8" fill="none" stroke="#be185d" stroke-width="2" stroke-linecap="round"/>
      <!-- grand golden tiara -->
      <polygon points="-24,-48 -14,-74 0,-56 14,-74 24,-48" fill="#fde047" stroke="#b45309" stroke-width="2.5"/>
      <circle cx="0" cy="-58" r="5" fill="#f43f5e"/>
      <!-- two tiny pups peeking at sides -->
      <circle cx="-78" cy="64" r="22" fill="#fffbeb" stroke="#d9a648" stroke-width="2.5"/>
      <circle cx="-84" cy="60" r="3.5" fill="#2b1b12"/><circle cx="-72" cy="60" r="3.5" fill="#2b1b12"/>
      <circle cx="78" cy="64" r="22" fill="#fffbeb" stroke="#d9a648" stroke-width="2.5"/>
      <circle cx="72" cy="60" r="3.5" fill="#2b1b12"/><circle cx="84" cy="60" r="3.5" fill="#2b1b12"/>
    </g>`,

  princess_starlight_unicorn: () => BACKDROPS.princesses('su', '#fef08a', '#fef3f9', '#e9d5ff') + `
    <g transform="translate(200,156)">
      <!-- rainbow dawnlight halo -->
      <circle cx="0" cy="-10" r="88" fill="none" stroke="#fde047" stroke-width="4" opacity="0.7"/>
      <circle cx="0" cy="-10" r="72" fill="#ffffff" opacity="0.45"/>
      <!-- flowing pastel mane -->
      <path d="M-12 -52 C-72 -44 -94 12 -64 68 C-40 48 -32 22 -18 8 Z" fill="#f9a8d4" stroke="#f472b6" stroke-width="2.5"/>
      <path d="M-24 -30 C-74 -14 -82 32 -52 76" fill="none" stroke="#c4b5fd" stroke-width="10" stroke-linecap="round"/>
      <!-- unicorn neck & regal head -->
      <path d="M-28 112 L-16 -24 L36 -18 L24 112 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="3"/>
      <path d="M-18 -24 C-16 -64 32 -66 56 -32 L74 -4 C78 8 66 20 50 18 L18 8 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>
      <!-- eye & blush -->
      <circle cx="24" cy="-26" r="5.5" fill="#4c1d95"/><circle cx="26" cy="-28" r="2" fill="#fff"/>
      <ellipse cx="38" cy="-10" rx="7" ry="4" fill="#fda4af" opacity="0.65"/>
      <!-- golden spiraled horn & crown -->
      <polygon points="16,-54 58,-126 32,-46" fill="#fde047" stroke="#d97706" stroke-width="2.5"/>
      <polygon points="-14,-52 -6,-72 6,-58 18,-72 22,-52" fill="#f59e0b"/>
      <path d="M58 -126 l4 12 l12 4 l-12 4 l-4 12 l-4 -12 l-12 -4 l12 -4 z" fill="#ffffff"/>
    </g>`,

  // ======================= CYBERPUNK =======================
  cyber_alley_drone: () => BACKDROPS.cyberpunk('ad', '#22d3ee', '#f43f5e') + `
    <g transform="translate(200,152)">
      <!-- twin thrusters -->
      <ellipse cx="-82" cy="-10" rx="34" ry="10" fill="#22d3ee" opacity="0.45"/>
      <ellipse cx="82" cy="-10" rx="34" ry="10" fill="#22d3ee" opacity="0.45"/>
      <line x1="-82" y1="-10" x2="82" y2="-10" stroke="#94a3b8" stroke-width="8"/>
      <!-- drone chassis -->
      <polygon points="-48,-24 48,-24 62,14 34,36 -34,36 -62,14" fill="#1e293b" stroke="#22d3ee" stroke-width="3"/>
      <!-- glowing optic lens -->
      <circle cx="0" cy="6" r="22" fill="#0f172a" stroke="#f43f5e" stroke-width="4"/>
      <circle cx="0" cy="6" r="11" fill="#f43f5e"/>
      <circle cx="-4" cy="2" r="4" fill="#fff"/>
      <!-- stun arc underneath -->
      <path d="M-24 44 L-6 66 L10 52 L28 74" fill="none" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
    </g>`,

  cyber_chrome_knife: () => BACKDROPS.cyberpunk('ck', '#f43f5e', '#22d3ee') + `
    <g transform="translate(200,150) rotate(-32)">
      <!-- energy slash trail -->
      <path d="M-120 -18 Q0 -62 126 -6" fill="none" stroke="#f43f5e" stroke-width="14" opacity="0.35" stroke-linecap="round"/>
      <!-- cyber kunai / spike blade -->
      <polygon points="-24,-18 118,0 -24,18 -40,0" fill="#e2e8f0" stroke="#22d3ee" stroke-width="3"/>
      <polygon points="-16,-8 96,0 -16,8" fill="#f43f5e"/>
      <!-- cyber grip & ring -->
      <rect x="-82" y="-10" width="46" height="20" rx="4" fill="#1e293b" stroke="#94a3b8" stroke-width="2.5"/>
      <circle cx="-102" cy="0" r="16" fill="none" stroke="#22d3ee" stroke-width="5"/>
    </g>`,

  cyber_street_runner: () => BACKDROPS.cyberpunk('sr', '#fde047', '#f43f5e') + `
    <g transform="translate(200,158)">
      <!-- speed lines -->
      <line x1="-150" y1="-40" x2="-60" y2="-40" stroke="#22d3ee" stroke-width="3" opacity="0.6"/>
      <line x1="-165" y1="12" x2="-74" y2="12" stroke="#f43f5e" stroke-width="3" opacity="0.6"/>
      <!-- techwear jacket & collar -->
      <path d="M-54 114 L-36 10 L36 10 L54 114 Z" fill="#1e293b" stroke="#fde047" stroke-width="3"/>
      <path d="M-42 12 L-28 -18 L28 -18 L42 12 Z" fill="#f43f5e"/>
      <!-- head & neon visor -->
      <circle cx="0" cy="-34" r="28" fill="#f1c29b"/>
      <path d="M-30 -44 C-22 -74 28 -74 34 -42 L26 -38 L-28 -38 Z" fill="#0f172a"/>
      <rect x="-24" y="-42" width="48" height="14" rx="4" fill="#22d3ee" stroke="#ffffff" stroke-width="2"/>
      <!-- glowing virus packet cube -->
      <polygon points="74,-8 100,8 74,24 48,8" fill="#fde047" stroke="#f43f5e" stroke-width="2.5"/>
    </g>`,

  cyber_overclock_mod: () => BACKDROPS.cyberpunk('om', '#fde047', '#22d3ee') + `
    <g transform="translate(200,150)">
      <!-- circuit traces -->
      <g stroke="#22d3ee" stroke-width="3" opacity="0.7" fill="none">
        <path d="M-128 -44 L-68 -44 L-48 -24"/><path d="M-128 44 L-68 44 L-48 24"/>
        <path d="M128 -44 L68 -44 L48 -24"/><path d="M128 44 L68 44 L48 24"/>
      </g>
      <!-- glowing microchip -->
      <rect x="-56" y="-56" width="112" height="112" rx="14" fill="#0f172a" stroke="#fde047" stroke-width="4"/>
      <rect x="-38" y="-38" width="76" height="76" rx="8" fill="#1e293b" stroke="#22d3ee" stroke-width="2.5"/>
      <!-- lightning bolt core -->
      <polygon points="8,-30 -20,6 0,6 -10,32 22,-4 2,-4" fill="#fde047"/>
    </g>`,

  cyber_ice_firewall: () => BACKDROPS.cyberpunk('if', '#22d3ee', '#f43f5e') + `
    <g transform="translate(200,150)">
      <!-- hex firewall grid -->
      <polygon points="0,-88 76,-44 76,44 0,88 -76,44 -76,-44" fill="#083344" opacity="0.82" stroke="#22d3ee" stroke-width="5"/>
      <polygon points="0,-60 52,-30 52,30 0,60 -52,30 -52,-30" fill="none" stroke="#f43f5e" stroke-width="3" stroke-dasharray="10 6"/>
      <!-- alert lock symbol -->
      <rect x="-24" y="-6" width="48" height="36" rx="6" fill="#f43f5e"/>
      <path d="M-14 -6 L-14 -22 A14 14 0 0 1 14 -22 L14 -6" fill="none" stroke="#e2e8f0" stroke-width="6"/>
      <circle cx="0" cy="12" r="6" fill="#0f172a"/>
    </g>`,

  cyber_holo_decoy: () => BACKDROPS.cyberpunk('hd', '#e879f9', '#22d3ee') + `
    <g transform="translate(200,158)">
      <!-- holo projector base -->
      <ellipse cx="0" cy="76" rx="56" ry="14" fill="#1e293b" stroke="#22d3ee" stroke-width="3"/>
      <polygon points="-42,72 -96,-72 96,-72 42,72" fill="#22d3ee" opacity="0.18"/>
      <!-- glitching hologram figure -->
      <g opacity="0.82">
        <circle cx="0" cy="-34" r="24" fill="none" stroke="#22d3ee" stroke-width="3.5"/>
        <path d="M-36 42 L-22 -4 L22 -4 L36 42 Z" fill="none" stroke="#e879f9" stroke-width="3.5"/>
        <line x1="-54" y1="-20" x2="54" y2="-20" stroke="#fde047" stroke-width="2.5" stroke-dasharray="12 8"/>
        <line x1="-62" y1="12" x2="62" y2="12" stroke="#22d3ee" stroke-width="2.5" stroke-dasharray="14 6"/>
      </g>
    </g>`,

  cyber_neon_blade: () => BACKDROPS.cyberpunk('nb', '#f43f5e', '#22d3ee') + `
    <g transform="translate(200,156)">
      <!-- neon katana slash arc -->
      <path d="M-142 54 Q-10 -96 144 -56" fill="none" stroke="#f43f5e" stroke-width="16" opacity="0.45" stroke-linecap="round"/>
      <path d="M-136 48 Q-10 -92 140 -52" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
      <!-- cyber samurai silhouette -->
      <path d="M-48 112 L-28 8 L28 8 L48 112 Z" fill="#111827" stroke="#f43f5e" stroke-width="3"/>
      <!-- cyber kabuto / visor -->
      <circle cx="0" cy="-28" r="26" fill="#1f2937" stroke="#94a3b8" stroke-width="2.5"/>
      <path d="M-44 -40 L0 -74 L44 -40 Z" fill="#0f172a" stroke="#22d3ee" stroke-width="2.5"/>
      <line x1="-18" y1="-26" x2="18" y2="-26" stroke="#f43f5e" stroke-width="6" stroke-linecap="round"/>
    </g>`,

  cyber_data_leech: () => BACKDROPS.cyberpunk('dl', '#10b981', '#22d3ee') + `
    <g transform="translate(200,154)">
      <!-- siphoning energy cables -->
      <path d="M-138 -36 C-72 -44 -56 26 -24 20" fill="none" stroke="#10b981" stroke-width="6" stroke-linecap="round"/>
      <path d="M138 -36 C72 -44 56 26 24 20" fill="none" stroke="#22d3ee" stroke-width="6" stroke-linecap="round"/>
      <!-- hooded net-hacker -->
      <path d="M-56 112 L-44 -14 C-38 -72 38 -72 44 -14 L56 112 Z" fill="#0f172a" stroke="#10b981" stroke-width="3"/>
      <ellipse cx="0" cy="-14" rx="28" ry="30" fill="#020617"/>
      <!-- glowing dual eyes -->
      <polygon points="-18,-18 -4,-14 -16,-10" fill="#10b981"/>
      <polygon points="18,-18 4,-14 16,-10" fill="#10b981"/>
      <!-- crimson/emerald siphon orb -->
      <circle cx="0" cy="44" r="20" fill="#10b981" opacity="0.88"/>
      <circle cx="0" cy="44" r="10" fill="#ecfdf5"/>
    </g>`,

  cyber_emp_surge: () => BACKDROPS.cyberpunk('es', '#38bdf8', '#fde047') + `
    <g transform="translate(200,150)">
      <!-- concentric EMP shockwaves -->
      <circle cx="0" cy="0" r="110" fill="none" stroke="#38bdf8" stroke-width="3" opacity="0.35"/>
      <circle cx="0" cy="0" r="78" fill="none" stroke="#22d3ee" stroke-width="5" opacity="0.65"/>
      <circle cx="0" cy="0" r="46" fill="#22d3ee" opacity="0.32" stroke="#fde047" stroke-width="4"/>
      <circle cx="0" cy="0" r="22" fill="#ffffff"/>
      <!-- branching electric arcs -->
      <path d="M0 -24 L-18 -64 L10 -86 L-8 -118" fill="none" stroke="#fde047" stroke-width="4"/>
      <path d="M24 0 L68 -16 L92 12 L124 -8" fill="none" stroke="#fde047" stroke-width="4"/>
      <path d="M-24 0 L-68 18 L-94 -10 L-126 12" fill="none" stroke="#fde047" stroke-width="4"/>
      <path d="M0 24 L18 66 L-12 88 L8 116" fill="none" stroke="#fde047" stroke-width="4"/>
    </g>`,

  cyber_zeroday_phantom: () => BACKDROPS.cyberpunk('zp', '#e879f9', '#22d3ee') + `
    <g transform="translate(200,154)">
      <!-- phantom wings of code -->
      <path d="M-20 4 L-134 -62 L-96 14 L-122 52 L-20 34 Z" fill="#a21caf" opacity="0.72" stroke="#e879f9" stroke-width="2.5"/>
      <path d="M20 4 L134 -62 L96 14 L122 52 L20 34 Z" fill="#0e7490" opacity="0.72" stroke="#22d3ee" stroke-width="2.5"/>
      <!-- sleek assassin frame -->
      <path d="M-38 112 L-24 2 L24 2 L38 112 Z" fill="#0f172a" stroke="#e879f9" stroke-width="3"/>
      <polygon points="0,-64 26,-32 18,4 -18,4 -26,-32" fill="#1e293b" stroke="#22d3ee" stroke-width="3"/>
      <!-- glowing phantom X visor -->
      <line x1="-14" y1="-34" x2="14" y2="-22" stroke="#fde047" stroke-width="4"/>
      <line x1="14" y1="-34" x2="-14" y2="-22" stroke="#fde047" stroke-width="4"/>
    </g>`,

  cyber_overlord_cypher: () => BACKDROPS.cyberpunk('oc', '#fde047', '#f43f5e') + `
    <g transform="translate(200,154)">
      <!-- holographic throne halo -->
      <polygon points="0,-108 92,-54 92,54 0,108 -92,54 -92,-54" fill="none" stroke="#fde047" stroke-width="3" opacity="0.65"/>
      <!-- armored cyber-overlord shoulders -->
      <path d="M-86 112 L-72 6 L-30 -6 L30 -6 L72 6 L86 112 Z" fill="#111827" stroke="#f43f5e" stroke-width="3.5"/>
      <polygon points="-76,12 -32,-12 -24,28 -68,42" fill="#1e293b" stroke="#22d3ee" stroke-width="2.5"/>
      <polygon points="76,12 32,-12 24,28 68,42" fill="#1e293b" stroke="#22d3ee" stroke-width="2.5"/>
      <!-- crowned cyber helmet -->
      <polygon points="-26,-48 26,-48 34,-12 0,10 -34,-12" fill="#0f172a" stroke="#fde047" stroke-width="3"/>
      <polygon points="-28,-50 -16,-78 0,-60 16,-78 28,-50" fill="#fde047"/>
      <rect x="-20" y="-30" width="40" height="10" rx="3" fill="#22d3ee"/>
    </g>`,

  // ======================= SCI-FI =======================
  scifi_repair_bot: () => BACKDROPS.scifi('rb', '#38bdf8', '#fde047') + `
    <g transform="translate(200,154)">
      <!-- divine shield bubble -->
      <circle cx="0" cy="4" r="88" fill="#38bdf8" opacity="0.16" stroke="#fde047" stroke-width="4"/>
      <!-- glossy white utility droid -->
      <circle cx="0" cy="18" r="46" fill="#f8fafc" stroke="#94a3b8" stroke-width="3.5"/>
      <path d="M-44 18 L44 18" stroke="#38bdf8" stroke-width="5"/>
      <circle cx="0" cy="-38" r="28" fill="#f8fafc" stroke="#94a3b8" stroke-width="3"/>
      <rect x="-20" y="-48" width="40" height="18" rx="9" fill="#0f172a"/>
      <circle cx="-8" cy="-39" r="5" fill="#38bdf8"/><circle cx="8" cy="-39" r="5" fill="#38bdf8"/>
      <!-- cute antenna & wrench arm -->
      <line x1="0" y1="-66" x2="0" y2="-84" stroke="#f59e0b" stroke-width="4"/>
      <circle cx="0" cy="-86" r="6" fill="#fde047"/>
      <path d="M46 16 L76 -4" stroke="#cbd5e1" stroke-width="8" stroke-linecap="round"/>
      <circle cx="80" cy="-8" r="10" fill="none" stroke="#f59e0b" stroke-width="5"/>
    </g>`,

  scifi_plasma_lance: () => BACKDROPS.scifi('pl', '#38bdf8', '#f59e0b') + `
    <g transform="translate(200,150)">
      <!-- diagonal orbital laser beam -->
      <line x1="-150" y1="-110" x2="150" y2="110" stroke="#38bdf8" stroke-width="34" opacity="0.35" stroke-linecap="round"/>
      <line x1="-150" y1="-110" x2="150" y2="110" stroke="#7dd3fc" stroke-width="16" stroke-linecap="round"/>
      <line x1="-150" y1="-110" x2="150" y2="110" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>
      <!-- targeting reticle -->
      <circle cx="24" cy="18" r="58" fill="none" stroke="#f59e0b" stroke-width="3" stroke-dasharray="12 8"/>
      <circle cx="24" cy="18" r="30" fill="none" stroke="#fde047" stroke-width="2.5"/>
    </g>`,

  scifi_shield_cadet: () => BACKDROPS.scifi('sc', '#38bdf8', '#f59e0b') + `
    <g transform="translate(200,156)">
      <!-- trooper torso & helmet -->
      <path d="M-48 112 L-34 8 L34 8 L48 112 Z" fill="#e2e8f0" stroke="#3b82f6" stroke-width="3"/>
      <circle cx="0" cy="-34" r="30" fill="#f8fafc" stroke="#64748b" stroke-width="3"/>
      <path d="M-22 -38 L22 -38 L16 -20 L-16 -20 Z" fill="#0284c7" stroke="#7dd3fc" stroke-width="2"/>
      <!-- glowing hexagonal energy buckler -->
      <polygon points="56,-22 104,4 104,58 56,84 8,58 8,4" fill="#38bdf8" opacity="0.48" stroke="#e0f2fe" stroke-width="4"/>
      <polygon points="56,-4 88,14 88,48 56,66 24,48 24,14" fill="none" stroke="#fde047" stroke-width="2.5"/>
    </g>`,

  scifi_stasis_field: () => BACKDROPS.scifi('sf', '#67e8f9', '#f59e0b') + `
    <g transform="translate(200,150)">
      <!-- temporal stasis rings -->
      <ellipse cx="0" cy="0" rx="108" ry="44" transform="rotate(-24)" fill="none" stroke="#38bdf8" stroke-width="4"/>
      <ellipse cx="0" cy="0" rx="108" ry="44" transform="rotate(24)" fill="none" stroke="#f59e0b" stroke-width="4"/>
      <circle cx="0" cy="0" r="64" fill="#0ea5e9" opacity="0.28" stroke="#e0f2fe" stroke-width="4"/>
      <!-- glowing hourglass stasis core -->
      <polygon points="-24,-34 24,-34 0,0 24,34 -24,34 0,0" fill="#fde047" opacity="0.9" stroke="#ffffff" stroke-width="2.5"/>
    </g>`,

  scifi_phase_barrier: () => BACKDROPS.scifi('pb', '#38bdf8', '#fde047') + `
    <g transform="translate(200,150)">
      <!-- shimmering curved deflector wall -->
      <path d="M-92 84 C-72 -68 72 -68 92 84 Z" fill="#38bdf8" opacity="0.28" stroke="#7dd3fc" stroke-width="5"/>
      <path d="M-64 78 C-48 -32 48 -32 64 78" fill="none" stroke="#fde047" stroke-width="3.5" stroke-dasharray="10 6"/>
      <!-- relay emitters -->
      <rect x="-106" y="70" width="28" height="24" rx="5" fill="#e2e8f0" stroke="#475569" stroke-width="2.5"/>
      <rect x="78" y="70" width="28" height="24" rx="5" fill="#e2e8f0" stroke="#475569" stroke-width="2.5"/>
      <circle cx="0" cy="18" r="18" fill="#ffffff" opacity="0.9"/>
    </g>`,

  scifi_orbital_turret: () => BACKDROPS.scifi('ot', '#38bdf8', '#f59e0b') + `
    <g transform="translate(200,154)">
      <!-- twin cannon barrels -->
      <rect x="-26" y="-82" width="16" height="68" rx="4" fill="#cbd5e1" stroke="#475569" stroke-width="2.5"/>
      <rect x="10" y="-82" width="16" height="68" rx="4" fill="#cbd5e1" stroke="#475569" stroke-width="2.5"/>
      <circle cx="-18" cy="-84" r="9" fill="#38bdf8"/><circle cx="18" cy="-84" r="9" fill="#38bdf8"/>
      <!-- armored turret dome & tripod -->
      <path d="M-64 68 L-34 22 L34 22 L64 68" fill="none" stroke="#94a3b8" stroke-width="12" stroke-linecap="round"/>
      <path d="M-54 24 C-54 -36 54 -36 54 24 Z" fill="#f8fafc" stroke="#3b82f6" stroke-width="3.5"/>
      <circle cx="0" cy="-2" r="14" fill="#f59e0b" stroke="#0f172a" stroke-width="3"/>
      <circle cx="0" cy="-4" r="92" fill="none" stroke="#fde047" stroke-width="3" opacity="0.65"/>
    </g>`,

  scifi_valkyrie_interceptor: () => BACKDROPS.scifi('vi', '#38bdf8', '#f59e0b') + `
    <g transform="translate(200,152)">
      <!-- twin afterburner plumes -->
      <polygon points="-24,48 -14,116 -4,48" fill="#38bdf8" opacity="0.8"/>
      <polygon points="4,48 14,116 24,48" fill="#38bdf8" opacity="0.8"/>
      <!-- swept starfighter wings -->
      <polygon points="0,-94 128,44 36,36 24,58 -24,58 -36,36 -128,44" fill="#f8fafc" stroke="#3b82f6" stroke-width="3.5"/>
      <polygon points="0,-78 58,28 -58,28" fill="#cbd5e1"/>
      <polygon points="-108,34 -56,-6 -48,22" fill="#f59e0b"/>
      <polygon points="108,34 56,-6 48,22" fill="#f59e0b"/>
      <!-- cockpit canopy -->
      <ellipse cx="0" cy="-24" rx="14" ry="30" fill="#0284c7" stroke="#7dd3fc" stroke-width="2.5"/>
    </g>`,

  scifi_aegis_sentinel: () => BACKDROPS.scifi('as', '#38bdf8', '#fde047') + `
    <g transform="translate(200,156)">
      <!-- gleaming mech paladin -->
      <circle cx="0" cy="-4" r="96" fill="none" stroke="#fde047" stroke-width="4" opacity="0.65"/>
      <!-- broad titanium pauldrons -->
      <polygon points="-96,-14 -44,-44 -34,26 -86,34" fill="#f8fafc" stroke="#f59e0b" stroke-width="3.5"/>
      <polygon points="96,-14 44,-44 34,26 86,34" fill="#f8fafc" stroke="#f59e0b" stroke-width="3.5"/>
      <!-- armored chest & energy core -->
      <polygon points="-46,-36 46,-36 38,84 -38,84" fill="#e2e8f0" stroke="#3b82f6" stroke-width="3.5"/>
      <polygon points="0,-8 22,12 0,34 -22,12" fill="#38bdf8" stroke="#ffffff" stroke-width="3"/>
      <!-- sentinel helm -->
      <polygon points="-24,-74 24,-74 28,-38 -28,-38" fill="#f8fafc" stroke="#475569" stroke-width="3"/>
      <rect x="-18" y="-60" width="36" height="10" rx="4" fill="#38bdf8"/>
    </g>`,

  scifi_ion_barrage: () => BACKDROPS.scifi('ib', '#38bdf8', '#fde047') + `
    <g transform="translate(200,150)">
      <!-- triple orbital ion beams descending -->
      <rect x="-86" y="-150" width="22" height="240" fill="#38bdf8" opacity="0.65"/>
      <rect x="-14" y="-150" width="28" height="260" fill="#7dd3fc" opacity="0.9"/>
      <rect x="-5" y="-150" width="10" height="260" fill="#ffffff"/>
      <rect x="64" y="-150" width="22" height="240" fill="#38bdf8" opacity="0.65"/>
      <!-- impact shockwaves -->
      <ellipse cx="0" cy="88" rx="126" ry="26" fill="#fde047" opacity="0.45"/>
      <ellipse cx="0" cy="88" rx="74" ry="14" fill="#ffffff" opacity="0.85"/>
    </g>`,

  scifi_titan_colossus: () => BACKDROPS.scifi('tc', '#f59e0b', '#38bdf8') + `
    <g transform="translate(200,158)">
      <!-- colossal war-mech silhouette -->
      <rect x="-98" y="-58" width="54" height="72" rx="10" fill="#cbd5e1" stroke="#f59e0b" stroke-width="4"/>
      <rect x="44" y="-58" width="54" height="72" rx="10" fill="#cbd5e1" stroke="#f59e0b" stroke-width="4"/>
      <!-- shoulder missile pods -->
      <circle cx="-78" cy="-38" r="6" fill="#ef4444"/><circle cx="-62" cy="-38" r="6" fill="#ef4444"/>
      <circle cx="62" cy="-38" r="6" fill="#ef4444"/><circle cx="78" cy="-38" r="6" fill="#ef4444"/>
      <!-- heavy chassis -->
      <polygon points="-58,-46 58,-46 48,88 -48,88" fill="#f8fafc" stroke="#3b82f6" stroke-width="4"/>
      <circle cx="0" cy="10" r="24" fill="#0f172a" stroke="#f59e0b" stroke-width="4"/>
      <circle cx="0" cy="10" r="14" fill="#38bdf8"/>
      <!-- armored head -->
      <rect x="-26" y="-84" width="52" height="36" rx="8" fill="#e2e8f0" stroke="#475569" stroke-width="3"/>
      <rect x="-18" y="-72" width="36" height="10" rx="3" fill="#fde047"/>
    </g>`,

  scifi_solaris_dreadnought: () => BACKDROPS.scifi('sd', '#fde047', '#38bdf8') + `
    <g transform="translate(200,150)">
      <!-- solar halo behind flagship -->
      <circle cx="0" cy="-24" r="92" fill="#f59e0b" opacity="0.22"/>
      <!-- massive capital dreadnought hull -->
      <polygon points="0,-102 68,-14 146,38 56,64 0,92 -56,64 -146,38 -68,-14" fill="#f8fafc" stroke="#3b82f6" stroke-width="3.5"/>
      <polygon points="0,-84 44,-6 0,74 -44,-6" fill="#cbd5e1" stroke="#f59e0b" stroke-width="3"/>
      <!-- solaris golden command tower & plasma strip -->
      <rect x="-14" y="-36" width="28" height="48" rx="6" fill="#1e3a8a" stroke="#fde047" stroke-width="3"/>
      <line x1="0" y1="-84" x2="0" y2="68" stroke="#38bdf8" stroke-width="5"/>
      <!-- engine glow -->
      <ellipse cx="-38" cy="78" rx="18" ry="6" fill="#38bdf8"/>
      <ellipse cx="38" cy="78" rx="18" ry="6" fill="#38bdf8"/>
    </g>`,
};

let count = 0;
for (const [cardId, build] of Object.entries(ART_BUILDERS)) {
  const svg = wrapSvg(build());
  fs.writeFileSync(path.join(OUT_DIR, `${cardId}.svg`), svg, 'utf8');
  count++;
}
console.log(`Generated ${count} bespoke SVG card artworks in ${OUT_DIR}`);
