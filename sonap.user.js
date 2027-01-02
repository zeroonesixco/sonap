// ==UserScript==
// @name         sonap
// @namespace    https://zeroonesix.co
// @version      1.4.0
// @description  Dark mode and custom login screens for the PAN-OS web UI. Unofficial.
// @author       Zero One Six
// @license      MIT
// @homepageURL  https://github.com/zeroonesixco/sonap
// @supportURL   https://github.com/zeroonesixco/sonap/issues
// @updateURL    https://raw.githubusercontent.com/zeroonesixco/sonap/main/sonap.user.js
// @downloadURL  https://raw.githubusercontent.com/zeroonesixco/sonap/main/sonap.user.js
// @match        https://*/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        GM_addElement
// @connect      *
// @inject-into  content
// @sandbox      DOM
// ==/UserScript==
//
// Runs on every https page but does nothing unless the page fingerprints as a
// PAN-OS management UI (login page or main app). Per-site off switch is in the
// Violentmonkey menu. For belt and suspenders, narrow @match to your mgmt hosts:
//   // @match https://10.0.0.1/*
//   // @match https://fw01.example.com/*

(function () {
  'use strict';

  // =============================================================
  //  Settings
  // =============================================================
  const PRESETS = {
    classic:  { label: 'Classic (no restyle)' },
    midnight: { label: 'Midnight',      bg: '#1e2329', bg2: '#0f1216', card: '#1b2027', cardAlpha: 1,    text: '#e6e6e6', accent: '#4ea1ff', logo: 'mono',  scan: false, mono: false },
    graphite: { label: 'Graphite',      bg: '#2b2d31', bg2: '#1a1b1e', card: '#232428', cardAlpha: 1,    text: '#f2f3f5', accent: '#f0883e', logo: 'mono',  scan: false, mono: false },
    nord:     { label: 'Nord',          bg: '#2e3440', bg2: '#242933', card: '#3b4252', cardAlpha: 1,    text: '#eceff4', accent: '#88c0d0', logo: 'mono',  scan: false, mono: false },
    solar:    { label: 'Solarized',     bg: '#002b36', bg2: '#001e26', card: '#073642', cardAlpha: 1,    text: '#eee8d5', accent: '#b58900', logo: 'mono',  scan: false, mono: false },
    glass:    { label: 'Frosted Glass', bg: '#1f1c2c', bg2: '#5b5694', card: '#ffffff', cardAlpha: 0.12, text: '#ffffff', accent: '#c3b8ff', logo: 'mono',  scan: false, mono: false },
    amber:    { label: 'Amber CRT',     bg: '#0a0700', bg2: '',        card: '#120d02', cardAlpha: 1,    text: '#ffb000', accent: '#ffb000', logo: 'mono',  scan: true,  mono: true  },
    phosphor: { label: 'Green CRT',     bg: '#000a02', bg2: '',        card: '#021205', cardAlpha: 1,    text: '#33ff66', accent: '#33ff66', logo: 'mono',  scan: true,  mono: true  },
    daylight: { label: 'Daylight',      bg: '#e9edf2', bg2: '#cfd8e3', card: '#ffffff', cardAlpha: 1,    text: '#1d232b', accent: '#0b65c2', logo: 'native', scan: false, mono: false }
  };
  const ENVS = {
    none:    { label: '',            color: '' },
    prod:    { label: 'PRODUCTION',  color: '#d64545' },
    staging: { label: 'STAGING',     color: '#e0a020' },
    lab:     { label: 'LAB',         color: '#2fa36b' },
    dev:     { label: 'DEV',         color: '#3b82f6' },
    dr:      { label: 'DR',          color: '#8b6cff' }
  };
  const DEFAULTS = {
    global: { mode: 'auto', intensity: 0.92, symbols: true, stripe: true, keys: false, charts: false, board: false, accMenu: true },
    theme: Object.assign({ preset: 'midnight' }, PRESETS.midnight),
    hosts: {},
    // Custom logo lives outside the theme so switching presets doesnt wipe it.
    // mode: '' (follow preset logo style) | 'z16' (built-in Zero One Six wordmark) | 'neon' (built-in Hackedy Hack neon) | 'any' (built-in Any Any Any chrome) | 'text' | 'image'
    logo: { mode: '', text: '{name}', size: 30, accent: false, img: '', src: '' },
    // Login banner typewriter effect. cps = characters per second.
    banner: { type: false, cps: 40, caret: true },
    ui: { open: {}, views: {} } // which settings sections are expanded, and the view picked for each chart
  };
  delete DEFAULTS.theme.label;
  const LOGO_MAX_BYTES = 256 * 1024;
  const LOGO_MAX_W = 600, LOGO_MAX_H = 200;

  // Built-in Zero One Six wordmark. Plain vector outlines, no font or network needed.
  // Drawn inline and filled from loginCss, so it follows the theme colors. To swap in your own mark, replace viewBox and d.
  const Z16_MARK = {
    label: 'Zero One Six',
    viewBox: '186 102 1449 134',
    transform: 'translate(0 342) scale(.1 -.1)',
    d: 'M1874 2365c-3-11-4-65-2-120l3-100 473 4 472 4 0-12c0-14-28-38-170-152-58-46-107-86-110-89-3-3-27-23-55-45-27-22-57-46-66-55-9-8-38-33-64-55-27-22-68-56-90-75-23-19-63-53-90-75-26-22-83-70-126-107-43-36-98-81-123-99-26-18-46-37-46-43-1-6-3-63-6-126l-5-115 13-16 13-15 120 7c66 4 350 5 631 2l511-6 8 12c9 16 7 223-4 234-4 4-212 3-461-3l-455-9-8 8-9 9 8 15c5 9 37 37 71 64 142 111 194 153 313 252 69 57 141 118 161 135 19 17 57 49 83 71 26 21 58 48 70 60 13 11 71 60 130 109l107 90-3 128-3 129-643 2-643 2-5-20zM3374 2378c-7-11-6-1277 1-1288l6-10 584 0 583 0 6 16c3 9 6 60 6 114l0 98-12 9-13 10-450-6c-247-4-458-3-467 1l-16 8-4 132-3 133 12 11 12 10 376-4 375-5 1 19c3 71 1 215-4 220-3 3-176 5-385 4-209 0-382 3-385 7-2 4-1 71 2 148l6 140 465 0c256 0 471 4 478 8l12 8 0 102c0 56-4 107-8 112l-7 10-583 0c-321 0-586-3-588-7zM4749 2379l-9-5-1-638-1-638 8-8c5-4 55-10 112-12l102-5 11 13 11 14-3 212-4 213 210 2c116 2 215 0 221-5 6-4 48-52 93-107 45-55 93-111 105-125 12-14 43-52 68-85 26-33 59-74 75-91l29-31 120-5 119-6 13 10c6 6 12 23 12 38l0 28-27 34c-16 18-37 42-49 53-12 11-52 56-90 100-38 44-87 100-109 124-22 23-40 50-40 59l0 17 26-3c15-1 54 4 88 12l62 14 35 27c19 15 47 45 62 68l27 40 3 238 3 237-11 43-12 42-53 52-53 52-43 11-44 12-528 3c-291 1-533-1-538-4zm1046-253l13-21 0-155c0-85-4-163-9-172l-10-18-403 0-404 0-6 16c-3 9-6 91-6 183l0 167 11 11 10 10 396 0 395 0 13-21zM6830 2380l-425-5-50-26-50-27-37-53-37-54-1-477 0-477 21-41c12-22 42-58 67-79l45-39 55-11 55-11 404 0 404 0 47 12c75 18 138 72 172 147l20 44 0 450 0 451-22 45c-12 24-38 61-58 81l-37 37-64 22c-34 11-68 20-73 19-6-1-202-5-436-8zm445-645l0-410-401-3-402-2-6 15c-8 21-9 776-1 798l7 17 402-2 401-3 0-410zM8479 2378c-68-14-89-20-89-28 0-4-11-12-25-18-14-6-41-36-60-66l-35-55 0-475 0-475 21-41c12-22 42-58 67-79l45-39 55-11 55-11 406 0 406 1 48 12 47 13 46 38 45 38 25 55 24 55 0 437 0 436-17 49-18 50-46 46-45 45-50 13-49 13-411 2c-226 1-427-1-445-5zm836-643l0-410-399-3-400-2-8 12c-4 7-8 189-8 404l0 390 12 12 12 12 396-2 395-3 0-410zM9766 2383c-4-4-4-131-1-283 3-151 2-437-3-635l-8-360 12-14 12-13 99-1c55 0 105 3 112 8l13 7-6 242c-3 132-9 343-12 469l-6 227 14 0c17 0 53-39 123-130 27-36 59-76 71-90 12-14 93-110 180-215 219-263 306-368 322-384 8-8 32-38 54-68 48-64 52-65 196-61l114 3 0 640c0 352 0 646-1 653l-1 12-115 0-116 0-4-12c-2-7-1-213 3-458 4-245 4-455 0-468l-8-23-10 6c-5 3-37 41-70 83-86 111-127 162-164 207-19 22-71 85-117 140-45 55-85 102-89 105-3 3-24 28-46 55-21 28-49 61-61 75-33 39-92 110-157 189-33 40-69 79-80 87l-20 14-112 0c-61 0-114-3-118-7zM11273 2383c-5-2-8-294-7-650l1-648 579-5 579-5 16 13 17 13 0 104 0 104-17 14-16 14-100-8c-55-4-261-8-459-9l-359-2-8 14c-5 7-9 73-9 146l0 132 13 2c6 0 181 2 387 2l375 1 3 109 3 109-9 9-10 10-378 1-379 2-3 134-3 133 13 16 13 15 460-6c254-3 465-3 471 1l10 7 2 107 2 107-13 8c-10 7-1154 12-1174 6zM13364 2371c-59-16-116-60-152-115l-27-41 0-221 0-222 18-19c9-11 17-24 17-30 0-19 82-78 133-96l52-18 405 2c223 1 411 1 418 0l13-1-3-142-3-143-399-3-399-2-12 17-13 17 5 33 6 33-14 4c-8 2-60 7-117 9l-103 5-9-22-8-23 8-76 9-76 18-28c41-65 94-104 165-121l47-12 414 0 414 0 34 11c85 26 138 73 171 148l20 46-1 180-2 180-12 35c-18 54-64 108-121 140l-51 30-431 0-432 0-6 16c-3 9-6 67-6 130l0 115 10 20 11 19 392 0 393 0 12-12 12-12 0-48 0-49 118 3 117 3 3 59 3 60-21 55c-31 83-83 134-163 160l-37 13-424 1-423 2-49-14zM14655 2380c-4-6-6-297-6-647l0-636 9-9c12-12 201-13 213-1l9 9-2 645-3 644-107 3-106 3-7-11zM15041 2372c-18-34 34-123 115-197 6-5 33-37 60-70 83-102 226-268 271-315 54-57 54-55-15-131-32-35-116-131-186-214-71-82-151-176-180-209-28-32-57-72-64-88l-13-30 16-25 17-25 30 6c17 3 68 6 114 6l83 0 28 28c15 15 52 58 82 96 51 66 63 80 111 136 12 14 43 52 68 85 26 33 51 65 57 72 5 7 16 19 23 28 20 24 37 18 68-22 15-21 31-40 34-43 3-3 21-25 40-50 19-25 48-61 65-80 29-35 44-53 153-186l50-61 122-7 122-7 14 12c8 6 14 25 14 41l0 29-77 87c-43 48-101 114-129 147-147 171-193 224-236 270-26 27-50 58-54 68l-6 18 59 66c32 37 69 79 82 93 13 14 39 45 59 70 20 25 41 50 47 55 5 6 53 60 105 120 52 61 107 123 123 140l28 30-3 35-3 35-128 3-127 3-18-18c-18-18-145-172-232-283-25-31-65-82-89-112l-45-56-17 7c-9 3-43 40-75 81-65 83-91 115-115 139-8 9-30 36-49 61-34 45-81 101-127 153l-25 27-118 0-119 0-10-18z'
  };

  // Built-in neon wordmark. Keeps its own colors in every theme. Outline is stored once and drawn
  // twice (soft backdrop + gradient text). The glow spills past the viewBox on purpose.
  const NEON_D = 'M0 50.55L0 14.55L4.05 14.55L4.05 30.5L32.8 30.5L32.8 14.55L36.9 14.55L36.9 50.55L32.8 50.55L32.8 34.6L4.05 34.6L4.05 50.55L0 50.55ZM42.6 50.55L42.6 20.55Q42.6 18.9 43.4 17.52Q44.2 16.15 45.58 15.35Q46.95 14.55 48.6 14.55L72.6 14.55Q74.25 14.55 75.63 15.35Q77 16.15 77.8 17.52Q78.6 18.9 78.6 20.55L78.6 50.55L74.55 50.55L74.55 37.4L46.65 37.4L46.65 50.55L42.6 50.55L42.6 50.55M46.65 33.35L74.55 33.35L74.55 20.55Q74.55 19.75 73.97 19.17Q73.4 18.6 72.6 18.6L48.6 18.6Q47.8 18.6 47.23 19.17Q46.65 19.75 46.65 20.55L46.65 33.35L46.65 33.35ZM90.3 50.55Q88.65 50.55 87.28 49.75Q85.9 48.95 85.1 47.57Q84.3 46.2 84.3 44.55L84.3 20.55Q84.3 18.9 85.1 17.52Q85.9 16.15 87.28 15.35Q88.65 14.55 90.3 14.55L120.2 14.55L120.2 18.6L90.3 18.6Q89.5 18.6 88.92 19.17Q88.35 19.75 88.35 20.55L88.35 44.55Q88.35 45.35 88.92 45.92Q89.5 46.5 90.3 46.5L120.2 46.5L120.2 50.55L90.3 50.55ZM125.45 50.55L125.45 14.55L129.55 14.55L129.55 30.5L141.15 30.5L154.55 14.55L159.75 14.55L159.75 14.6L144.7 32.55L159.8 50.5L159.8 50.55L154.55 50.55L141.15 34.6L129.55 34.6L129.55 50.55L125.45 50.55ZM165.35 50.55L165.35 14.55L198.2 14.55L198.2 18.6L169.4 18.6L169.4 30.5L192.55 30.5L192.55 34.6L169.4 34.6L169.4 46.5L198.2 46.5L198.2 50.55L165.35 50.55ZM203.65 50.55L203.65 14.55L233.65 14.55Q235.3 14.55 236.68 15.35Q238.05 16.15 238.85 17.52Q239.65 18.9 239.65 20.55L239.65 44.55Q239.65 46.2 238.85 47.57Q238.05 48.95 236.68 49.75Q235.3 50.55 233.65 50.55L203.65 50.55M209.65 46.5L233.65 46.5Q234.45 46.5 235.03 45.92Q235.6 45.35 235.6 44.55L235.6 20.55Q235.6 19.75 235.03 19.17Q234.45 18.6 233.65 18.6L209.65 18.6Q208.85 18.6 208.28 19.17Q207.7 19.75 207.7 20.55L207.7 44.55Q207.7 45.35 208.28 45.92Q208.85 46.5 209.65 46.5ZM260.6 50.55L260.6 50.55L260.6 37L244.05 14.55L248.7 14.55L262.65 32.15L276.45 14.55L281.2 14.55L264.65 37L264.65 50.55L260.6 50.55ZM299.2 50.55L299.2 14.55L303.25 14.55L303.25 30.5L332 30.5L332 14.55L336.1 14.55L336.1 50.55L332 50.55L332 34.6L303.25 34.6L303.25 50.55L299.2 50.55ZM341.8 50.55L341.8 20.55Q341.8 18.9 342.6 17.52Q343.4 16.15 344.78 15.35Q346.15 14.55 347.8 14.55L371.8 14.55Q373.45 14.55 374.83 15.35Q376.2 16.15 377 17.52Q377.8 18.9 377.8 20.55L377.8 50.55L373.75 50.55L373.75 37.4L345.85 37.4L345.85 50.55L341.8 50.55L341.8 50.55M345.85 33.35L373.75 33.35L373.75 20.55Q373.75 19.75 373.18 19.17Q372.6 18.6 371.8 18.6L347.8 18.6Q347 18.6 346.43 19.17Q345.85 19.75 345.85 20.55L345.85 33.35L345.85 33.35ZM389.5 50.55Q387.85 50.55 386.48 49.75Q385.1 48.95 384.3 47.57Q383.5 46.2 383.5 44.55L383.5 20.55Q383.5 18.9 384.3 17.52Q385.1 16.15 386.48 15.35Q387.85 14.55 389.5 14.55L419.4 14.55L419.4 18.6L389.5 18.6Q388.7 18.6 388.13 19.17Q387.55 19.75 387.55 20.55L387.55 44.55Q387.55 45.35 388.13 45.92Q388.7 46.5 389.5 46.5L419.4 46.5L419.4 50.55L389.5 50.55ZM424.65 50.55L424.65 14.55L428.75 14.55L428.75 30.5L440.35 30.5L453.75 14.55L458.95 14.55L458.95 14.6L443.9 32.55L459 50.5L459 50.55L453.75 50.55L440.35 34.6L428.75 34.6L428.75 50.55L424.65 50.55Z';
  const NEON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" class="z16-art" viewBox="-6 8 471 49" role="img" aria-label="Hackedy Hack">
    <defs>
      <linearGradient id="z16-neon-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00f0ff"/><stop offset=".5" stop-color="#ff007f"/><stop offset="1" stop-color="#ffee00"/></linearGradient>
      <filter id="z16-neon-glow" x="-36" y="-21.45" width="531" height="108" filterUnits="userSpaceOnUse">
        <feGaussianBlur stdDeviation="3" result="b1"/><feGaussianBlur stdDeviation="12" result="b2"/>
        <feMerge><feMergeNode in="b2"/><feMergeNode in="b1"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <filter id="z16-neon-back" x="-60" y="-45.45" width="579" height="156" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="20"/></filter>
    </defs>
    <path d="${NEON_D}" fill="#00f0ff" stroke="#00f0ff" stroke-width="2" opacity=".8" filter="url(#z16-neon-back)"/>
    <path d="${NEON_D}" fill="url(#z16-neon-grad)" stroke="#ff007f" stroke-width="2" filter="url(#z16-neon-glow)"/>
  </svg>`;

  // Built-in chrome wordmark, for the rule nobody admits to writting. One "ANY" outline, drawn three times.
  const ANY_D = 'M0 50.55L0 20.55Q0 18.9 .8 17.52Q1.6 16.15 2.97 15.35Q4.35 14.55 6 14.55L30 14.55Q31.65 14.55 33.03 15.35Q34.4 16.15 35.2 17.52Q36 18.9 36 20.55L36 50.55L31.95 50.55L31.95 37.4L4.05 37.4L4.05 50.55L0 50.55M4.05 33.35L31.95 33.35L31.95 20.55Q31.95 19.75 31.38 19.17Q30.8 18.6 30 18.6L6 18.6Q5.2 18.6 4.63 19.17Q4.05 19.75 4.05 20.55L4.05 33.35ZM41.7 50.55L41.7 14.55L47.25 14.55L73.65 45.95L73.65 14.55L77.7 14.55L77.7 50.55L72.15 50.55L45.75 19.15L45.75 50.55L41.7 50.55ZM98.65 50.55L98.65 37L82.1 14.55L86.75 14.55L100.7 32.15L114.5 14.55L119.25 14.55L102.7 37L102.7 50.55L98.65 50.55Z';
  const ANY_SVG = `<svg xmlns="http://www.w3.org/2000/svg" class="z16-art" viewBox="-4 11 402 43" role="img" aria-label="Any Any Any">
    <defs>
      <linearGradient id="z16-any-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2980b9"/><stop offset=".48" stop-color="#fff"/><stop offset=".5" stop-color="#000"/><stop offset=".52" stop-color="#e67e22"/><stop offset="1" stop-color="#f1c40f"/></linearGradient>
      <filter id="z16-any-bevel" x="-12" y="2" width="422" height="70" filterUnits="userSpaceOnUse"><feDropShadow dx="2" dy="4" stdDeviation="3" flood-color="#000" flood-opacity=".8"/></filter>
    </defs>
    <g fill="url(#z16-any-grad)" stroke="#fff" stroke-width="1.5" filter="url(#z16-any-bevel)">
      ${[0, 137.3, 274.6].map((x) => `<path transform="translate(${x} 0)" d="${ANY_D}"/>`).join('')}
    </g>
  </svg>`;

  // Full-color built-ins, keyed by logo mode. These ignore the theme colors.
  const ART = { neon: NEON_SVG, any: ANY_SVG };

  const HOST = location.host;

  // Stored and imported settings all pass through these before anything uses them. Values end up in
  // stylesheets on a login page, so each field is checked against what the panel itself can produce.
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const oneOf = (v, list, d) => (list.includes(v) ? v : d);
  const str = (v, d) => (typeof v === 'string' ? v : d);
  const clamp = (v, lo, hi, d) => { const n = parseFloat(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  function hex(v, d) {
    if (typeof v !== 'string') return d;
    if (/^#[0-9a-f]{6}$/i.test(v)) return v;
    return /^#[0-9a-f]{3}$/i.test(v) ? '#' + v.slice(1).replace(/./g, '$&$&') : d;
  }
  const LOGO_DATA = /^data:image\/(png|jpe?g|gif|webp|svg\+xml)(;\s*[\w-]+=[\w."-]+)*;base64,[a-z0-9+/=]+$/i;

  function cleanGlobal(v) {
    const d = DEFAULTS.global, g = Object.assign({}, d, v);
    return { mode: oneOf(g.mode, ['auto', 'dark', 'light'], d.mode), intensity: clamp(g.intensity, 0.8, 1, d.intensity), symbols: !!g.symbols, stripe: !!g.stripe, keys: !!g.keys, charts: !!g.charts, board: !!g.board, accMenu: !!g.accMenu };
  }
  function cleanTheme(v) {
    const d = DEFAULTS.theme, t = Object.assign({}, d, v);
    return {
      preset: oneOf(t.preset, Object.keys(PRESETS), 'custom'),
      bg: hex(t.bg, d.bg), bg2: hex(t.bg2, ''), card: hex(t.card, d.card), cardAlpha: clamp(t.cardAlpha, 0.05, 1, d.cardAlpha),
      text: hex(t.text, d.text), accent: hex(t.accent, d.accent), bannerText: hex(t.bannerText, ''),
      logo: oneOf(t.logo, ['mono', 'plate', 'native'], d.logo), scan: !!t.scan, mono: !!t.mono
    };
  }
  function cleanHosts(v) {
    const out = {};
    if (isObj(v)) Object.keys(v).forEach((k) => {
      const h = v[k];
      if (k === '__proto__' || !isObj(h)) return;
      out[k] = { name: str(h.name, ''), env: oneOf(h.env, Object.keys(ENVS), 'none'), envColor: hex(h.envColor, ''), ribbon: h.ribbon === undefined ? true : !!h.ribbon, tapZone: str(h.tapZone, '').slice(0, 63) };
    });
    return out;
  }
  function cleanLogo(v) {
    const d = DEFAULTS.logo, l = Object.assign({}, d, v);
    // Only accept stored images as data: URLs; never let settings point the page at a remote host.
    const raw = str(l.img, '');
    const img = raw.length <= LOGO_MAX_BYTES * 1.4 && LOGO_DATA.test(raw) ? raw : '';
    let mode = oneOf(l.mode, ['', 'z16', 'text', 'image'].concat(Object.keys(ART)), d.mode);
    if (mode === 'image' && !img) mode = '';
    return { mode, text: str(l.text, d.text), size: clamp(l.size, 14, 56, d.size), accent: !!l.accent, img, src: str(l.src, '') };
  }
  function cleanBanner(v) {
    const d = DEFAULTS.banner, b = Object.assign({}, d, v);
    return { type: !!b.type, cps: Math.round(clamp(b.cps, 5, 200, d.cps)), caret: !!b.caret };
  }

  function load() {
    let raw = null;
    try { if (typeof GM_getValue === 'function') raw = GM_getValue('cfg', null); } catch (e) {}
    if (raw === null) { try { raw = localStorage.getItem('z16dm_cfg'); } catch (e) {} }
    let c = {};
    try { c = typeof raw === 'string' ? JSON.parse(raw) : (raw || {}); } catch (e) { c = {}; }
    if (!isObj(c)) c = {};
    return {
      global: cleanGlobal(c.global),
      theme: cleanTheme(c.theme),
      hosts: cleanHosts(c.hosts),
      logo: cleanLogo(c.logo),
      banner: cleanBanner(c.banner),
      ui: { open: Object.assign({}, c.ui && c.ui.open), views: Object.assign({}, c.ui && c.ui.views) },
      known: Object.assign({}, c.known),     // hosts confirmed as PAN-OS
      blocked: Object.assign({}, c.blocked)  // hosts the user turned off
    };
  }
  let cfg = load();
  function save() {
    const s = JSON.stringify(cfg);
    try { if (typeof GM_setValue === 'function') { GM_setValue('cfg', s); return; } } catch (e) {}
    try { localStorage.setItem('z16dm_cfg', s); } catch (e) {}
  }
  const hostCfg = () => Object.assign({ name: '', env: 'none', envColor: '', ribbon: true, tapZone: '' }, cfg.hosts[HOST]);
  const setHost = (k, v) => { cfg.hosts[HOST] = Object.assign(hostCfg(), { [k]: v }); save(); };
  const envColor = (h) => h.envColor || (ENVS[h.env] || ENVS.none).color;
  const envLabel = (h) => (ENVS[h.env] || ENVS.none).label;

  // ============================================
  //  Color helpers (contrast math is WCAG 2.x)
  // ============================================
  function hexToRgb(h) {
    h = (h || '#000').replace('#', '');
    if (h.length === 3) h = h.split('').map((x) => x + x).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgba = (h, a) => { const [r, g, b] = hexToRgb(h); return `rgba(${r},${g},${b},${a})`; };
  function lum([r, g, b]) {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  function contrast(a, b) {
    const la = lum(a), lb = lum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }
  // Card is drawn over the background; blend to get what the eye actualy sees.
  function effectiveCard(t) {
    const c = hexToRgb(t.card), bg = hexToRgb(t.bg), a = t.cardAlpha;
    return c.map((v, i) => Math.round(v * a + bg[i] * (1 - a)));
  }
  const onColor = (hex) => (contrast(hexToRgb(hex), [255, 255, 255]) >= contrast(hexToRgb(hex), [17, 17, 17]) ? '#ffffff' : '#111111');

  // ========================================================================
  //  Page detection
  // ========================================================================
  // Nothing is applied until the page proves it's a PAN-OS management UI.
  // Every check needs two independant signals so a random PHP or ExtJS site never matches.
  //   Login page:        PAN-OS login form fields AND its login stylesheet or challenge field.
  //   Logout page:       /php/logout.php AND the login stylesheet AND the logout message (it has no form fields).
  //   Main UI:           PAN-OS ExtJS 3 asset path AND the app's own header/footer panels.
  //   XML API browser:   /php/rest/browse.php AND the ExtJS 3 asset path AND <body class="api">.
  //   REST API docs:     /restapi-doc/ AND the Redoc script AND a PAN-OS title.
  // Hosts that pass are remembered so later visits can apply styles at document-start (no flash).
  const path = location.pathname.toLowerCase();
  let isLogin = /\/php\/(login|logout)\.php/.test(path); // only trusted for known hosts; re-checked below
  let active = false;

  // Stylesheet path varies: /styles/login/css/ on some boxes, /login/css/ on others.
  const hasLoginCss = () => !!document.querySelector('link[href*="login/css/login-admin.css"]');
  const fpLogout = () =>
    /\/php\/logout\.php$/.test(path) && hasLoginCss() && !!document.querySelector('.login_fields #logout_message');
  const fpLogin = () =>
    fpLogout() ||
    (!!(document.getElementById('login_form') && document.getElementById('passwd')) &&
     (hasLoginCss() || !!document.getElementById('challengePwd')));
  const hasExtAssets = () => !!document.querySelector('link[href*="/js/lib/extjs3/"], script[src*="/js/lib/extjs3/"]');
  const fpMain = () =>
    hasExtAssets() && !!document.getElementById('headerPanel') && !!document.getElementById('footerPanel');
  const fpApi = () => path === '/php/rest/browse.php' && hasExtAssets() && !!document.body && document.body.classList.contains('api');
  const isDocsPath = /^\/restapi-doc(\/|$)/.test(path);
  const fpDocs = () => isDocsPath && !!document.querySelector('script[src*="redoc"]') && /^PAN-OS\b.*\bAPI\b/i.test(document.title);
  // Other pages a firewall serves. Not recognizing one of these is no reason to forget the host.
  const isPanPath = /^\/(php|api|restapi|restapi-doc)(\/|$)/.test(path);

  const isBlocked = () => !!(cfg.blocked && cfg.blocked[HOST]);
  const isKnown = () => !!(cfg.known && cfg.known[HOST]);
  function remember(on) {
    cfg.known = cfg.known || {};
    if (on) cfg.known[HOST] = 1; else delete cfg.known[HOST];
    save();
  }

  // =====================================================
  //  CSS builders
  // =====================================================
  const UI_CSS = `
    #z16-dm-btn { position:fixed; right:12px; bottom:12px; z-index:2147483647; width:34px; height:34px;
      border-radius:50%; border:1px solid #555; background:#222; color:#eee; font:16px/30px Arial,sans-serif;
      text-align:center; cursor:pointer; opacity:.6; box-shadow:0 2px 6px rgba(0,0,0,.4); padding:0; }
    #z16-dm-btn:hover, #z16-dm-btn:focus-visible { opacity:1; outline:2px solid #4ea1ff; outline-offset:2px; }
    #z16-dm-panel { position:fixed; right:12px; bottom:54px; z-index:2147483647; display:none; flex-direction:column;
      max-height:min(80vh, 640px); width:300px; background:#16191d; color:#d8dbe0; border:1px solid #3a3f46; border-radius:10px;
      font:12px/1.4 Arial,sans-serif; box-shadow:0 10px 30px rgba(0,0,0,.6); text-align:left; overflow:hidden; }
    #z16-dm-panel * { font-family:Arial,sans-serif; box-sizing:border-box; }
    #z16-dm-panel .z16-head { display:flex; align-items:center; gap:2px; padding:9px 8px 9px 12px; background:#1e2228;
      border-bottom:1px solid #2c3137; flex:0 0 auto; }
    #z16-dm-panel .z16-title { flex:1; font-weight:bold; font-size:13px; color:#f0f2f5; min-width:0; }
    #z16-dm-panel .z16-title small { display:block; font-weight:normal; font-size:11px; color:#8b93a0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    #z16-dm-panel .z16-icon { background:none; border:0; color:#9aa3af; width:26px; height:26px; border-radius:6px; padding:0;
      font-size:14px; line-height:26px; cursor:pointer; }
    #z16-dm-panel .z16-icon:hover { background:#2c323a; color:#fff; }
    #z16-dm-panel .z16-body { overflow-y:auto; padding:6px 8px 10px; flex:1 1 auto; }
    #z16-dm-panel details.z16-sec { border:1px solid #2a2f35; border-radius:8px; margin:6px 0; background:#1b1f24; }
    #z16-dm-panel details.z16-sec > summary { list-style:none; cursor:pointer; padding:8px 10px; font-size:11px; font-weight:bold;
      letter-spacing:.07em; text-transform:uppercase; color:#8ab4ff; display:flex; align-items:center; gap:8px; border-radius:8px; user-select:none; }
    #z16-dm-panel details.z16-sec > summary::-webkit-details-marker { display:none; }
    #z16-dm-panel details.z16-sec > summary::before { content:"\\25B8"; color:#6b7480; font-size:11px; transition:transform .15s; }
    #z16-dm-panel details.z16-sec[open] > summary::before { transform:rotate(90deg); }
    #z16-dm-panel details.z16-sec > summary:hover { background:#222830; }
    #z16-dm-panel details.z16-sec[open] > summary { border-bottom:1px solid #2a2f35; border-radius:8px 8px 0 0; }
    #z16-dm-panel .z16-sec-body { padding:6px 10px 8px; }
    #z16-dm-panel .z16-sub { margin:10px 0 2px; font-size:10px; letter-spacing:.08em; text-transform:uppercase; color:#7d8693; }
    #z16-dm-panel .z16-sub:first-child { margin-top:2px; }
    #z16-dm-panel label { display:flex; justify-content:space-between; align-items:center; gap:10px; margin:6px 0; color:#d8dbe0; min-height:22px; }
    #z16-dm-panel input[type=text], #z16-dm-panel select, #z16-dm-panel textarea {
      background:#0f1216; color:#eee; border:1px solid #3a3f46; border-radius:5px; padding:4px 6px; font-size:12px; }
    #z16-dm-panel input[type=text], #z16-dm-panel select { width:140px; }
    #z16-dm-panel input[type=range] { width:120px; accent-color:#4ea1ff; }
    #z16-dm-panel input[type=checkbox] { accent-color:#4ea1ff; width:15px; height:15px; margin:0; }
    #z16-dm-panel input[type=color] { width:44px; height:22px; border:1px solid #3a3f46; border-radius:4px; background:none; padding:0; cursor:pointer; }
    #z16-dm-panel input[type=file] { width:150px; font-size:11px; color:#aab; }
    #z16-dm-panel textarea { width:100%; height:64px; margin-top:6px; font-family:monospace; resize:vertical; }
    #z16-dm-panel button { background:#2b3138; color:#eee; border:1px solid #475059; border-radius:5px; padding:4px 10px; cursor:pointer; font-size:12px; }
    #z16-dm-panel button:hover { background:#38404a; }
    #z16-dm-panel .z16-btns { display:flex; gap:6px; margin:6px 0; }
    #z16-dm-panel .z16-inline { display:flex; align-items:center; gap:6px; }
    #z16-dm-panel .z16-val { font-size:11px; color:#aab4c0; min-width:34px; text-align:right; }
    #z16-dm-panel *:focus-visible { outline:2px solid #4ea1ff; outline-offset:1px; }
    #z16-dm-panel .z16-hint { font-size:11px; color:#8b93a0; margin:3px 0 4px; }
    #z16-dm-panel .z16-hint.err { color:#ff9b9b; }
    #z16-dm-panel .z16-hint.ok { color:#8fdc9f; }
    #z16-dm-panel .z16-opt { display:flex; flex-flow:row nowrap; align-items:center; gap:6px; margin:6px 0; min-height:22px; }
    #z16-dm-panel .z16-opt label { flex:0 1 auto; margin:0; }
    #z16-dm-panel .z16-opt input { flex:0 0 auto; margin-left:auto; }
    #z16-dm-panel .z16-q { flex:0 0 auto; width:16px; height:16px; padding:0; border-radius:50%; font:bold 10px/14px Arial,sans-serif; text-align:center; color:#aab4c0; cursor:help; }
    #z16-help { position:fixed; z-index:1; width:240px; padding:7px 10px; background:#2b3138; color:#eee; border:1px solid #475059; border-radius:6px;
      font-size:11px; line-height:1.45; box-shadow:0 4px 14px rgba(0,0,0,.5); pointer-events:none; }
    #z16-help[hidden] { display:none; }
    #z16-contrast { margin:8px 0 2px; padding:6px 8px; border-radius:6px; background:#0f1216; border:1px solid #2a2f35; }
    #z16-contrast.bad { background:#3a1414; border-color:#5a2020; color:#ffb3b3; }
    #z16-contrast button { margin-left:6px; }
    @media (prefers-reduced-motion: reduce) { #z16-dm-panel details.z16-sec > summary::before { transition:none; } }
    #z16-ribbon { position:fixed; top:0; left:0; right:0; z-index:2147483646; height:26px; font:bold 12px/26px Arial,sans-serif;
      letter-spacing:.12em; text-align:center; pointer-events:none; box-shadow:0 2px 8px rgba(0,0,0,.35); }
    #z16-keys { position:fixed; left:50%; bottom:24px; transform:translateX(-50%); z-index:2147483647; background:#16191d; color:#d8dbe0;
      border:1px solid #3a3f46; border-radius:10px; padding:10px 16px; font:12px/1.8 Arial,sans-serif; box-shadow:0 10px 30px rgba(0,0,0,.6); white-space:pre; }
    #z16-stripe { position:fixed; top:0; left:0; right:0; height:3px; z-index:2147483646; pointer-events:none; }
    #z16-envtab { position:fixed; top:56px; left:50%; transform:translateX(-50%); z-index:2147483646; pointer-events:none;
      font:bold 10px/18px Arial,sans-serif; letter-spacing:.12em; padding:0 10px; border-radius:0 0 6px 6px; opacity:.92; }
  `;

  // Flip a color twice and you should be back where you started. White makes it home. So does grey.
  // Red leaves as #ff0000 and comes back as #ac3f3f. Something we cant quite figure out yet.
  //
  // const sonap = (color) => color.split('').reverse().join('');  // works on names, not on red
  // const panos = (red) => sonap(sonap(red));                     // so close
  function darkCss(i) {
    return `
      html.z16-dark { background:#111 !important; }
      html.z16-dark body { filter: invert(${i}) hue-rotate(180deg) !important; background:#fff !important; }
      html.z16-dark body img,
      html.z16-dark body video,
      html.z16-dark body picture,
      html.z16-dark body [style*="background-image"]:not([style*="gradient"]),
      html.z16-dark body .x-tree-node-icon { filter: invert(1) hue-rotate(180deg) !important; }
      html.z16-dark body canvas { filter: invert(1) hue-rotate(180deg) brightness(.82) !important; }
      html.z16-dark #headerPanel, html.z16-dark #footerPanel, html.z16-dark .z16-keep { filter: invert(1) hue-rotate(180deg) !important; }
      html.z16-dark #headerPanel img, html.z16-dark #footerPanel img, html.z16-dark .z16-keep img,
      html.z16-dark #headerPanel canvas, html.z16-dark #footerPanel canvas, html.z16-dark .z16-keep canvas,
      html.z16-dark #headerPanel [style*="background-image"], html.z16-dark #footerPanel [style*="background-image"] { filter:none !important; }
      html.z16-dark .ext-el-mask { background-color:#fff !important; opacity:.6 !important; }
      html.z16-dark ::-webkit-scrollbar { width:10px; height:10px; }
      html.z16-dark ::-webkit-scrollbar-thumb { background:#bbb; border-radius:5px; }
      html.z16-dark ::-webkit-scrollbar-track { background:#eee; }
      /* Status symbols for color-blind users; inherit text color so they work light or dark */
      .z16-sym { display:inline-block; margin-left:3px; font:bold 11px/1 Arial,sans-serif; vertical-align:middle; }
      ${cfg.global.symbols ? '' : '.z16-sym { display:none !important; }'}
    `;
  }

  function loginCss(t, h) {
    if (t.preset === 'classic') return '';
    const bg = t.bg2 ? `linear-gradient(160deg, ${t.bg} 0%, ${t.bg2} 100%)` : t.bg;
    const card = effectiveCard(t);
    const cardIsLight = lum(card) > 0.45;
    const env = envColor(h);
    const top = env || t.accent;
    const logo =
      t.logo === 'mono' ? `filter: brightness(0) ${cardIsLight ? '' : 'invert(1)'} !important; opacity:.92;` :
      t.logo === 'plate' ? 'background:#fff !important; padding:8px 14px !important; border-radius:8px !important;' : '';
    const font = t.mono ? `font-family:"Courier New",Courier,monospace !important;` : '';
    const glow = t.scan ? `text-shadow:0 0 6px ${rgba(t.text, 0.55)} !important;` : '';
    return `
      html, body { background:${bg} !important; background-attachment:fixed !important; min-height:100vh; }
      .loginscreen_logo, #formdiv, #login_form, #taLogin { background:transparent !important; }
      .login_fields {
        background:${rgba(t.card, t.cardAlpha)} !important; color:${t.text} !important;
        border:1px solid ${rgba(t.accent, 0.3)} !important; border-top:4px solid ${top} !important;
        border-radius:10px !important; box-shadow:0 12px 40px rgba(0,0,0,.45) !important;
        ${t.cardAlpha < 1 ? 'backdrop-filter:blur(14px) saturate(140%); -webkit-backdrop-filter:blur(14px) saturate(140%);' : ''}
      }
      .login_fields, .login_fields td, .login_fields span, .login_fields div, .login_fields a, .login_fields input { ${font} ${glow} }
      .login_fields td, .login_fields span, .login_fields div { color:${t.text} !important; }
      .login_fields > img { ${logo} }
      .login_fields input[type=text], .login_fields input[type=password] {
        background:transparent !important; color:${t.text} !important; caret-color:${t.accent};
        border:0 !important; border-bottom:1px solid ${rgba(t.text, 0.4)} !important; box-shadow:none !important;
      }
      .login_fields input::placeholder { color:${rgba(t.text, 0.65)} !important; }
      .login_fields input:-webkit-autofill { -webkit-text-fill-color:${t.text} !important; -webkit-box-shadow:0 0 0 40px ${rgba(t.card, 1)} inset !important; }
      .login_fields input[type=text]:focus, .login_fields input[type=password]:focus {
        outline:2px solid ${t.accent} !important; outline-offset:3px; border-bottom-color:${t.accent} !important; }
      .login_fields select { background:${rgba(t.card, 1)} !important; color:${t.text} !important; border:1px solid ${rgba(t.text, 0.3)} !important; }
      #submit { background:${t.accent} !important; color:${onColor(t.accent)} !important; border:0 !important;
        border-radius:6px !important; font-weight:bold !important; text-shadow:none !important; }
      #submit:disabled { opacity:.45 !important; }
      #submit:focus-visible { outline:2px solid ${t.text} !important; outline-offset:2px; }
      /* Logout page's Log In button is input#login, not #submit */
      .login_fields input#login { background:${t.accent} !important; color:${onColor(t.accent)} !important; border:0 !important;
        border-radius:6px !important; font-weight:bold !important; text-shadow:none !important; }
      .login_fields input#login:focus-visible { outline:2px solid ${t.text} !important; outline-offset:2px; }
      #trSSOLink { color:${t.accent} !important; }
      #dError { color:#ff7b7b !important; }
      #dError::before { content:"\\26A0  "; }
      #z16-devname { width:auto !important; float:none !important; margin:8px 0 4px !important; padding:0 !important;
        text-align:center !important; color:${t.text}; ${font} }
      #z16-devname .z16-pill { text-shadow:none !important; color:${env ? onColor(env) : t.text} !important; }
      /* Login banner (Device > Setup > Management > Login Banner). PAN-OS hard-codes near-black text in a <pre>.
         Only the wrapper that directly holds the <pre> gets the box; outer wrappers stay invisible. */
      #motd, #motd .msg { background:transparent !important; border:0 !important; box-shadow:none !important; }
      #motd .msg:has(> pre) { background:${rgba(t.card, t.cardAlpha)} !important; border:1px solid ${rgba(t.accent, 0.3)} !important;
        border-radius:8px !important; ${t.cardAlpha < 1 ? 'backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px);' : ''} }
      #motd pre { color:${t.bannerText || t.text} !important; background:transparent !important; border:0 !important;
        margin:0 !important; white-space:pre-wrap !important; ${font} ${glow} }
      #motd pre.z16-typing { cursor:pointer; }
      .z16-caret { display:inline-block; width:.55em; height:1.05em; margin-left:1px; vertical-align:text-bottom;
        background:currentColor; animation:z16blink 1s steps(1) infinite; }
      @keyframes z16blink { 50% { opacity:0; } }
      @media (prefers-reduced-motion: reduce) { .z16-caret { animation:none; } }
      .z16-sr { position:absolute !important; width:1px !important; height:1px !important; overflow:hidden !important;
        clip:rect(0 0 0 0) !important; white-space:nowrap !important; }
      ${customLogoActive() ? '.login_fields > img { display:none !important; }' : ''}
      #z16-logo { width:auto !important; float:none !important; margin:22px 24px 4px !important; padding:0 !important;
        text-align:center !important; line-height:1.1; overflow-wrap:anywhere; }
      #z16-logo .z16-logo-text { font-weight:bold; letter-spacing:.02em; font-size:${cfg.logo.size}px;
        color:${cfg.logo.accent ? t.accent : t.text} !important; ${font} ${glow} }
      #z16-logo svg { display:block; width:100%; height:auto; fill:${cfg.logo.accent ? t.accent : t.text} !important;
        ${t.scan ? `filter:drop-shadow(0 0 4px ${rgba(cfg.logo.accent ? t.accent : t.text, 0.55)});` : ''} }
      #z16-logo svg.z16-art { overflow:visible; filter:none; }
      #z16-logo img { max-width:100%; max-height:110px; display:inline-block; }
      #z16-devname b { font-size:15px; letter-spacing:.02em; }
      #z16-devname small { display:block; opacity:.7; font-size:11px; margin-top:2px; }
      #z16-devname .z16-pill { display:inline-block; margin-top:5px; padding:1px 8px; border-radius:10px; font:bold 10px/16px Arial,sans-serif;
        letter-spacing:.1em; background:${env || 'transparent'}; color:${env ? onColor(env) : t.text}; }
      ${t.scan ? `html::after { content:""; position:fixed; inset:0; pointer-events:none; z-index:2147483645;
        background:repeating-linear-gradient(to bottom, rgba(0,0,0,.22) 0, rgba(0,0,0,.22) 1px, transparent 1px, transparent 3px); }` : ''}
      .z16-unyellow { background-color:transparent !important; background-image:none !important; }
    `;
  }

  function putStyle(id, css) {
    let el = document.getElementById(id);
    if (!el) { el = document.createElement('style'); el.id = id; (document.head || document.documentElement).appendChild(el); }
    if (el.textContent !== css) el.textContent = css;
  }

  // ==================================================================
  //  Login page: strip legacy yellow, device name, ribbon
  // ==================================================================
  function isYellowish(rgb) {
    const m = rgb && rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/);
    if (!m) return false;
    const [r, g, b, a] = [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    return a > 0.1 && r > 190 && g > 140 && b < 130 && r - b > 90;
  }
  function stripYellow() {
    if (cfg.theme.preset === 'classic' || !document.body) return;
    document.body.querySelectorAll('*').forEach((el) => {
      if (el.closest('.login_fields') || (el.id && el.id.startsWith('z16-'))) return;
      if (isYellowish(getComputedStyle(el).backgroundColor)) el.classList.add('z16-unyellow');
    });
  }
  // =======================================
  //  Custom logo (text or stored image)
  // =======================================
  function customLogoActive() {
    const l = cfg.logo;
    return cfg.theme.preset !== 'classic' && (l.mode === 'z16' || ART[l.mode] || (l.mode === 'text' && l.text.trim()) || (l.mode === 'image' && l.img));
  }
  function fillVars(s) {
    const h = hostCfg();
    return s.replace(/\{name\}/gi, h.name || HOST).replace(/\{host\}/gi, HOST).replace(/\{env\}/gi, envLabel(h)).replace(/\s*·\s*$/, '').trim();
  }
  function renderLogo(card) {
    let el = document.getElementById('z16-logo');
    if (!customLogoActive()) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'z16-logo';
      const orig = card.querySelector(':scope > img');
      orig ? orig.before(el) : card.prepend(el);
    }
    el.innerHTML = '';
    if (cfg.logo.mode === 'text') {
      const s = document.createElement('div');
      s.className = 'z16-logo-text';
      s.textContent = fillVars(cfg.logo.text);
      el.appendChild(s);
    } else if (cfg.logo.mode === 'z16') {
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', Z16_MARK.viewBox);
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', Z16_MARK.label);
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('transform', Z16_MARK.transform);
      p.setAttribute('d', Z16_MARK.d);
      svg.appendChild(p);
      el.appendChild(svg);
    } else if (ART[cfg.logo.mode]) {
      el.innerHTML = ART[cfg.logo.mode]; // static strings above, no user input
    } else {
      const i = document.createElement('img');
      i.alt = 'Logo';
      i.src = cfg.logo.img; // data: URL only, allowed by the page CSP; never a remote URL
      el.appendChild(i);
    }
  }
  // Rasterize to fit the box and the storage cap. SVGs that are allready small are kept as-is.
  function normalizeImage(dataUrl, mime) {
    return new Promise((resolve, reject) => {
      if (/svg/.test(mime) && dataUrl.length <= LOGO_MAX_BYTES) return resolve(dataUrl);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, LOGO_MAX_W / img.naturalWidth, LOGO_MAX_H / img.naturalHeight);
        const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        let out = c.toDataURL('image/png');
        if (out.length > LOGO_MAX_BYTES) out = c.toDataURL('image/webp', 0.85);
        if (out.length > LOGO_MAX_BYTES) return reject(new Error('Image is still over 256 KB after resizing.'));
        resolve(out);
      };
      img.onerror = () => reject(new Error('That file did not decode as an image.'));
      img.src = dataUrl;
    });
  }
  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error('Could not read the file.'));
      r.readAsDataURL(blob);
    });
  }
  // One-time download through the userscript manager (bypasses the page CSP),
  // then stored locally. The login page never contacts the image host.
  function fetchLogo(url) {
    return new Promise((resolve, reject) => {
      if (!/^https?:\/\//i.test(url)) return reject(new Error('Use an http(s) URL.'));
      if (typeof GM_xmlhttpRequest !== 'function') return reject(new Error('Your userscript manager does not allow downloads. Upload the file instead.'));
      GM_xmlhttpRequest({
        method: 'GET', url, responseType: 'blob', timeout: 10000, anonymous: true,
        onload: (r) => {
          const blob = r.response;
          if (r.status < 200 || r.status >= 300 || !blob) return reject(new Error(`Download failed (HTTP ${r.status}).`));
          if (blob.type && !/^image\//.test(blob.type)) return reject(new Error(`Not an image (${blob.type}).`));
          if (blob.size > 5 * 1024 * 1024) return reject(new Error('Source image is over 5 MB.'));
          resolve(blob);
        },
        onerror: () => reject(new Error('Download failed. Check the URL or your network.')),
        ontimeout: () => reject(new Error('Download timed out.'))
      });
    });
  }

  // ==========================================================
  //  Login banner typewriter
  // ==========================================================
  // Types the banner out at cfg.banner.cps characters per second. Newlines get a short pause.
  // Click the banner to skip. Screen readers get the full text from a hidden copy right away,
  // and reduced-motion users just see the whole thing.
  let twFrame = null;
  function typewriter() {
    const pre = document.querySelector('#motd pre');
    if (!pre) return;
    if (pre.dataset.z16full === undefined) pre.dataset.z16full = pre.textContent;
    const full = pre.dataset.z16full;
    if (twFrame) { cancelAnimationFrame(twFrame); twFrame = null; }

    let sr = pre.parentElement.querySelector(':scope > .z16-sr');
    const b = cfg.banner;
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const show = () => { pre.textContent = full; pre.classList.remove('z16-typing'); pre.removeAttribute('aria-hidden'); if (sr) sr.remove(); };
    if (!b.type || reduce || cfg.theme.preset === 'classic' || !full.trim()) return show();

    if (!sr) { sr = document.createElement('span'); sr.className = 'z16-sr'; sr.textContent = full; pre.before(sr); }
    pre.setAttribute('aria-hidden', 'true');
    pre.classList.add('z16-typing');
    pre.textContent = '';
    const txt = document.createTextNode('');
    pre.appendChild(txt);
    let caret = null;
    if (b.caret) { caret = document.createElement('span'); caret.className = 'z16-caret'; pre.appendChild(caret); }

    const NEWLINE_PAUSE = 6; // in character-times
    const target = full.replace(/\s+$/, ''); // trailing newline would push the cursor onto its own line
    let i = 0, budget = 0, last = performance.now();
    const finish = () => {
      if (twFrame) cancelAnimationFrame(twFrame);
      twFrame = null;
      txt.data = target;
      pre.classList.remove('z16-typing');
    };
    const step = (now) => {
      budget += ((now - last) / 1000) * Math.max(1, b.cps);
      last = now;
      while (budget >= 1 && i < target.length) {
        const ch = target[i++];
        budget -= ch === '\n' ? NEWLINE_PAUSE : 1;
      }
      txt.data = target.slice(0, i);
      if (i < target.length) twFrame = requestAnimationFrame(step); else finish();
    };
    pre.onclick = () => { if (twFrame) finish(); };
    twFrame = requestAnimationFrame(step);
  }

  function renderLoginExtras() {
    const h = hostCfg();
    const card = document.querySelector('.login_fields');
    if (card) renderLogo(card);
    let dn = document.getElementById('z16-devname');
    if (card && cfg.theme.preset !== 'classic') {
      if (!dn) {
        dn = document.createElement('div');
        dn.id = 'z16-devname';
        const logo = card.querySelector(':scope > img');
        logo ? logo.after(dn) : card.prepend(dn);
      }
      const label = envLabel(h);
      dn.innerHTML = '';
      // If a text logo already shows the name, skip the duplicate line and and keep just the address.
      const logoHasName = customLogoActive() && cfg.logo.mode === 'text' && /\{name\}/i.test(cfg.logo.text);
      if (!logoHasName) { const b = document.createElement('b'); b.textContent = h.name || HOST; dn.appendChild(b); }
      if (h.name || logoHasName) { const s = document.createElement('small'); s.textContent = HOST; dn.appendChild(s); }
      if (label) { const p = document.createElement('span'); p.className = 'z16-pill'; p.textContent = label; dn.appendChild(document.createElement('br')); dn.appendChild(p); }
    } else if (dn) dn.remove();
    renderRibbon(h, true);
  }
  function renderRibbon(h, login) {
    const color = envColor(h), label = envLabel(h);
    const show = color && label && (login ? h.ribbon : cfg.global.stripe);
    const ids = login ? ['z16-ribbon'] : ['z16-stripe', 'z16-envtab'];
    ids.forEach((id) => { const e = document.getElementById(id); if (e && !show) e.remove(); });
    if (!show) return;
    const make = (id) => { let e = document.getElementById(id); if (!e) { e = document.createElement('div'); e.id = id; document.documentElement.appendChild(e); } return e; };
    if (login) {
      const r = make('z16-ribbon');
      r.style.background = color; r.style.color = onColor(color);
      r.textContent = `${label}  ·  ${h.name || HOST}`;
    } else {
      const s = make('z16-stripe'); s.style.background = color;
      const t = make('z16-envtab'); t.style.background = color; t.style.color = onColor(color);
      t.textContent = h.name ? `${label} · ${h.name}` : label;
    }
  }

  // ===========================================================================
  //  Post-login: natively dark floating bits, status symbols
  // ===========================================================================
  function isDarkBg(el) {
    const m = getComputedStyle(el).backgroundColor.match(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/);
    if (!m || (m[4] !== undefined && +m[4] < 0.5)) return false;
    return (+m[1] * 0.299 + +m[2] * 0.587 + +m[3] * 0.114) < 70;
  }
  function tagKeep(el) {
    if (!(el instanceof HTMLElement) || (el.id && el.id.startsWith('z16-'))) return;
    if (el.classList.contains('ext-el-mask') || el.closest('#headerPanel,#footerPanel,.z16-keep')) return;
    if (isDarkBg(el)) el.classList.add('z16-keep');
  }

  // Status icons are images named like interface_up.png / interface_down_noconfig.png.
  // Add a shape next to them so state never depends on telling red from green.
  const SYM = [
    { re: /(^|[_-])(noconfig|unconfigured|disabled|unknown|grey|gray|na)([_-]|$)/, ch: '○', tip: 'not configured' },
    { re: /(^|[_-])(down|fail|failed|error|red|critical|offline|disconnected|bad|unreachable|nok)([_-]|$)/, ch: '✕', tip: 'down' },
    { re: /(^|[_-])(warn|warning|yellow|amber|partial|degraded|suspended|pending)([_-]|$)/, ch: '▲', tip: 'warning' },
    { re: /(^|[_-])(up|green|ok|success|online|connected|healthy|active)([_-]|$)/, ch: '✓', tip: 'up' }
  ];
  function decorateStatus() {
    if (!cfg.global.symbols || !document.body) return;
    document.body.querySelectorAll('img:not([data-z16s])').forEach((img) => {
      img.setAttribute('data-z16s', '1');
      if (img.width > 24 || img.height > 24) return;
      const base = (img.getAttribute('src') || '').split('?')[0].split('/').pop().replace(/\.\w+$/, '').toLowerCase();
      if (!base) return;
      const hit = SYM.find((s) => s.re.test(base));
      if (!hit) return;
      const s = document.createElement('span');
      s.className = 'z16-sym';
      s.textContent = hit.ch;
      s.setAttribute('aria-hidden', 'true');
      img.after(s);
      if (!img.alt) img.alt = hit.tip;
    });
  }
  function watchPostLogin() {
    [...document.body.children].forEach(tagKeep);
    let pending = false;
    new MutationObserver((muts) => {
      muts.forEach((m) => { if (m.target === document.body) m.addedNodes.forEach((n) => setTimeout(() => tagKeep(n), 0)); });
      if (!pending) { pending = true; setTimeout(() => { pending = false; decorateStatus(); }, 300); }
    }).observe(document.body, { childList: true, subtree: true });
    decorateStatus();
  }

  // The XML API browser nests its dark bars, so check everything once. Parents come first in document order.
  // This page has no scripts to hold things up, so wait for load or the stylesheets may not be in yet.
  function keepDarkBars() {
    const tag = () => document.body.querySelectorAll('*').forEach(tagKeep);
    if (document.readyState === 'complete') tag(); else window.addEventListener('load', tag, { once: true });
  }

  // The REST API docs are drawn by Redoc, which has a dark code column and generated class names. Find the
  // classes with a dark background and flip those back. A stylesheet survives Redoc redrawing itself.
  function watchDocs() {
    const seen = new Set(), dark = [];
    const scan = () => {
      const before = dark.length;
      document.body.querySelectorAll('.redoc-wrap [class]').forEach((el) => {
        const c = el.getAttribute('class');
        if (seen.has(c)) return;
        seen.add(c);
        if (el instanceof HTMLElement && el.classList.length && isDarkBg(el)) dark.push([...el.classList].map((x) => '.' + CSS.escape(x)).join(''));
      });
      if (dark.length === before) return;
      const list = `:is(${dark.join(',')})`;
      putStyle('z16-docs', `html.z16-dark body ${list} { filter:invert(1) hue-rotate(180deg) !important; }
        html.z16-dark body ${list} ${list}, html.z16-dark body ${list} img { filter:none !important; }
        /* The logo has black lettering on a clear background, so let it flip with the page */
        html.z16-dark body .menu-content img { filter:none !important; }`);
    };
    let pending = false;
    new MutationObserver(() => { if (!pending) { pending = true; setTimeout(() => { pending = false; scan(); }, 300); } })
      .observe(document.body, { childList: true, subtree: true });
    scan();
  }

  // ===============================================
  //  Apply
  // ===============================================
  const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  const wantDark = () => cfg.global.mode === 'dark' || (cfg.global.mode === 'auto' && mq && mq.matches);

  function refresh() {
    putStyle('z16-ui', UI_CSS);
    if (isLogin) {
      putStyle('z16-panos-dark', loginCss(cfg.theme, hostCfg()));
      if (document.body) { stripYellow(); renderLoginExtras(); }
    } else {
      putStyle('z16-panos-dark', darkCss(cfg.global.intensity));
      document.documentElement.classList.toggle('z16-dark', wantDark());
      if (document.body) renderRibbon(hostCfg(), false);
    }
    updateContrast();
  }

  // =====================================================================
  //  Settings panel (lives on <html>, outside the inverted <body>)
  // =====================================================================
  let panel;
  const $ = (id) => panel && panel.querySelector('#' + id);

  function opts(map, sel, labelKey) {
    return Object.keys(map).map((k) => `<option value="${k}"${k === sel ? ' selected' : ''}>${labelKey ? (map[k][labelKey] || 'None') : map[k]}</option>`).join('');
  }

  function updateContrast() {
    const box = $('z16-contrast');
    if (!box) return;
    const t = cfg.theme;
    if (!isLogin || t.preset === 'classic') { box.style.display = 'none'; return; }
    box.style.display = '';
    const card = effectiveCard(t);
    const best = contrast([255, 255, 255], card) >= contrast([17, 17, 17], card) ? '#ffffff' : '#111111';
    const rText = contrast(hexToRgb(t.text), card);
    const rBanner = t.bannerText ? contrast(hexToRgb(t.bannerText), card) : rText;
    const worst = Math.min(rText, rBanner);
    const ok = worst >= 4.5;
    const grade = (r) => (r >= 7 ? '✓ AAA' : r >= 4.5 ? '✓ AA' : '⚠ below AA');
    box.className = ok ? '' : 'bad';
    box.innerHTML = `Text <b>${rText.toFixed(1)}:1</b> ${grade(rText)}` +
      (t.bannerText ? `<br>Banner <b>${rBanner.toFixed(1)}:1</b> ${grade(rBanner)}` : '');
    if (!ok) {
      const fix = document.createElement('button');
      fix.textContent = 'Fix';
      fix.onclick = (e) => {
        if (!e.isTrusted) return;
        if (rText < 4.5) { t.text = best; t.preset = 'custom'; }
        if (t.bannerText && rBanner < 4.5) t.bannerText = best;
        save(); syncInputs(); refresh();
      };
      box.appendChild(fix);
    }
  }

  function syncInputs() {
    if (!panel) return;
    const h = hostCfg(), t = cfg.theme, g = cfg.global;
    const setv = (id, v) => { const e = $(id); if (e) { if (e.type === 'checkbox') e.checked = !!v; else e.value = v; } };
    setv('z16-name', h.name); setv('z16-env', h.env); setv('z16-envc', envColor(h) || '#888888'); setv('z16-ribbon-cb', h.ribbon);
    setv('z16-mode', g.mode); setv('z16-int', g.intensity); setv('z16-sym', g.symbols); setv('z16-stripe-cb', g.stripe); setv('z16-keys-cb', g.keys);
    setv('z16-charts-cb', g.charts); setv('z16-board-cb', g.board); setv('z16-accmenu-cb', g.accMenu); setv('z16-tapzone', h.tapZone);
    setv('z16-preset', PRESETS[t.preset] ? t.preset : 'custom');
    if (t.preset !== 'classic') {
      setv('z16-bg', t.bg); setv('z16-bg2', t.bg2 || t.bg); setv('z16-solid', !t.bg2);
      setv('z16-card', t.card); setv('z16-alpha', t.cardAlpha); setv('z16-text', t.text); setv('z16-accent', t.accent);
      setv('z16-logostyle', t.logo); setv('z16-scan', t.scan);
      setv('z16-bannermatch', !t.bannerText); setv('z16-bannertext', t.bannerText || t.text);
      const br = $('z16-bannerrow'); if (br) br.style.display = t.bannerText ? '' : 'none';
    }
    const bn = cfg.banner;
    setv('z16-twon', bn.type); setv('z16-twcps', bn.cps); setv('z16-twcaret', bn.caret);
    const cv = $('z16-twcpsval'); if (cv) cv.textContent = `${bn.cps}/s`;
    const tr = $('z16-twrows'); if (tr) tr.style.display = bn.type ? '' : 'none';
    const classic = t.preset === 'classic';
    const themeRows = $('z16-theme-rows');
    if (themeRows) themeRows.style.display = classic ? 'none' : '';
    panel.querySelectorAll('.z16-needs-theme').forEach((d) => { d.style.display = classic ? 'none' : ''; });
    const l = cfg.logo;
    setv('z16-logomode', l.mode); setv('z16-logotext', l.text); setv('z16-logosize', l.size); setv('z16-logoaccent', l.accent);
    const show = (id, on) => { const e = $(id); if (e) e.style.display = on ? '' : 'none'; };
    show('z16-logo-default', !l.mode); show('z16-logo-textrows', l.mode === 'text'); show('z16-logo-imgrows', l.mode === 'image');
    show('z16-logo-accentrow', l.mode === 'text' || l.mode === 'z16');
  }

  function buildUi() {
    if (document.getElementById('z16-dm-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'z16-dm-btn';
    btn.type = 'button';
    btn.textContent = '◐';
    btn.title = isLogin ? 'Login screen theme' : 'Dark mode settings (Alt+Shift+N toggles)';
    btn.setAttribute('aria-label', btn.title);
    btn.setAttribute('aria-expanded', 'false');

    panel = document.createElement('div');
    panel.id = 'z16-dm-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'sonap settings');

    // Collapsible sections. Open/closed state is remembered between visits.
    const sec = (key, title, body, extraCls) => {
      const open = cfg.ui.open[key] !== undefined ? cfg.ui.open[key] : (key === 'device' || key === 'theme' || key === 'dark');
      return `<details class="z16-sec ${extraCls || ''}" data-sec="${key}"${open ? ' open' : ''}>
        <summary>${title}</summary><div class="z16-sec-body">${body}</div></details>`;
    };
    // A setting with its help text behind a "?".
    const opt = (id, name, help, input) => `<div class="z16-opt"><label for="${id}">${name}</label>
      <button type="button" class="z16-q" data-help="${help}" aria-label="About ${name}">?</button>${input}</div>`;
    const device = sec('device', 'This firewall', `
      <label>Friendly name <input type="text" id="z16-name" placeholder="${HOST}"></label>
      <label>Environment <select id="z16-env">${opts(ENVS, 'none', 'label')}</select></label>
      <label>Env color <input type="color" id="z16-envc"></label>
      ${isLogin ? '<label>Top ribbon <input type="checkbox" id="z16-ribbon-cb"></label>' : '<label>Env stripe + tab <input type="checkbox" id="z16-stripe-cb"></label>'}
    `);
    const login =
      sec('theme', 'Theme', `
        <label>Preset <select id="z16-preset">${opts(PRESETS, 'midnight', 'label')}<option value="custom">Custom</option></select></label>
        <div id="z16-theme-rows">
          <div class="z16-sub">Background</div>
          <label>Color <input type="color" id="z16-bg"></label>
          <label>Gradient end <input type="color" id="z16-bg2"></label>
          <label>Solid <input type="checkbox" id="z16-solid"></label>
          <div class="z16-sub">Login box</div>
          <label>Card <input type="color" id="z16-card"></label>
          <label>Opacity <input type="range" id="z16-alpha" min="0.05" max="1" step="0.05"></label>
          <label>Text <input type="color" id="z16-text"></label>
          <label>Accent <input type="color" id="z16-accent"></label>
          <label>CRT scanlines <input type="checkbox" id="z16-scan"></label>
          <div id="z16-contrast"></div>
        </div>
      `) +
      sec('logo', 'Logo', `
        <label>Show <select id="z16-logomode"><option value="">Default logo</option><option value="z16">Zero One Six</option><option value="neon">Hackedy Hack</option><option value="any">Any Any Any</option><option value="text">Text</option><option value="image">Custom image</option></select></label>
        <div id="z16-logo-default">
          <label>Style <select id="z16-logostyle"><option value="mono">Monochrome</option><option value="plate">White plate</option><option value="native">Original</option></select></label>
        </div>
        <div id="z16-logo-textrows">
          <label>Text <input type="text" id="z16-logotext" placeholder="{name}"></label>
          <div class="z16-hint">Variables: {name} {host} {env}</div>
          <label>Size <input type="range" id="z16-logosize" min="14" max="56" step="1"></label>
        </div>
        <div id="z16-logo-accentrow">
          <label>Use accent color <input type="checkbox" id="z16-logoaccent"></label>
        </div>
        <div id="z16-logo-imgrows">
          <label>Upload <input type="file" id="z16-logofile" accept="image/*"></label>
          <label>or URL <input type="text" id="z16-logourl" placeholder="https://..."></label>
          <div class="z16-btns"><button type="button" id="z16-logofetch">Fetch and save</button><button type="button" id="z16-logoclear">Clear</button></div>
          <div class="z16-hint" id="z16-logostatus">Downloaded once and stored locally. The login page never loads it from the web.</div>
        </div>
      `, 'z16-needs-theme') +
      sec('banner', 'Login banner', `
        <label>Match text color <input type="checkbox" id="z16-bannermatch"></label>
        <label id="z16-bannerrow">Banner color <input type="color" id="z16-bannertext"></label>
        <label>Typewriter effect <input type="checkbox" id="z16-twon"></label>
        <div id="z16-twrows">
          <label>Speed <span class="z16-inline"><span id="z16-twcpsval" class="z16-val"></span><input type="range" id="z16-twcps" min="5" max="200" step="5"></span></label>
          <label>Blinking cursor <input type="checkbox" id="z16-twcaret"></label>
          <div class="z16-btns"><button type="button" id="z16-twreplay">↻ Replay</button></div>
          <div class="z16-hint">Click the banner to skip ahead.</div>
        </div>
      `, 'z16-needs-theme') +
      sec('share', 'Share', `
        <div class="z16-btns"><button type="button" id="z16-export">Export</button><button type="button" id="z16-import">Import</button></div>
        <label>Include firewalls <input type="checkbox" id="z16-exphosts"></label>
        <textarea id="z16-io" placeholder="Export fills this box. Paste a theme here, then Import." spellcheck="false"></textarea>
        <div class="z16-hint" id="z16-iostatus">Include firewalls adds your saved hostnames, names, environments and tap zones. That export goes to the clipboard only.</div>
      `);
    const post =
      sec('dark', 'Dark mode', `
        <label>Mode <select id="z16-mode"><option value="auto">Auto (OS)</option><option value="dark">Dark</option><option value="light">Light</option></select></label>
        <label>Intensity <input type="range" id="z16-int" min="0.80" max="1" step="0.01"></label>
        <div class="z16-hint">Alt+Shift+N toggles dark and light (Option+Shift+N on a Mac).</div>
      `) +
      sec('a11y', 'Accessibility', `
        <label title="Adds ✓ ✕ ▲ ○ next to status icons">Status symbols <input type="checkbox" id="z16-sym"></label>
        <div class="z16-hint">✓ up · ✕ down · ▲ warning · ○ not configured</div>
      `) +
      sec('keys', 'Keyboard', `
        <label>Navigation keys <input type="checkbox" id="z16-keys-cb"></label>
        <div class="z16-hint">Press g, then a letter, to jump around the main UI. Press ? for the list.</div>
      `) +
      sec('charts', 'Charts', `
        ${opt('z16-charts-cb', 'Dashboard Charts', 'Replaces the treemaps in Top Applications and Top High Risk Applications. Click an app to open its traffic log.', '<input type="checkbox" id="z16-charts-cb">')}
        ${opt('z16-board-cb', 'ACC Charts', 'One page with every card on the ACC tab. Click a row to add an ACC filter, and again to remove it.', '<input type="checkbox" id="z16-board-cb">')}
        ${opt('z16-tapzone', 'Tap zone', 'Optional, for this firewall. If a tap zone logs sessions twice, enter its name to leave it out of the log search from the dashboard charts. The chart totals still include the tap traffic.', '<input type="text" id="z16-tapzone" maxlength="63" placeholder="none">')}
        <div class="z16-hint err" id="z16-chartstatus" role="status"></div>
      `) +
      sec('rules', 'Policies', `
        ${opt('z16-accmenu-cb', 'View in ACC', 'Adds View in ACC to the dropdown on a source, destination or application in the Security rules. It opens the ACC filtered to that object, in place of any filters already there.', '<input type="checkbox" id="z16-accmenu-cb">')}
        <div class="z16-hint err" id="z16-menustatus" role="status"></div>
      `);

    panel.innerHTML = `
      <div class="z16-head">
        <div class="z16-title">${isLogin ? 'Login theme' : 'Dark mode'}<small>${HOST}</small></div>
        <button type="button" class="z16-icon" id="z16-expall" title="Expand all" aria-label="Expand all sections">⊞</button>
        <button type="button" class="z16-icon" id="z16-colall" title="Collapse all" aria-label="Collapse all sections">⊟</button>
        <button type="button" class="z16-icon" id="z16-close" title="Close (Esc)" aria-label="Close settings">✕</button>
      </div>
      <div class="z16-body">${device}${isLogin ? login : post}</div>`;
    // Keep a copy of the styles in the panel. An older sonap running next to this one replaces the shared #z16-ui
    // stylesheet with its own, which has no rules for newer rows.
    const css = document.createElement('style');
    css.textContent = UI_CSS;
    panel.prepend(css);
    document.documentElement.appendChild(panel);
    document.documentElement.appendChild(btn);

    // The panel floats over the page's own buttons, like a widget's close button. Keep clicks to ourselves.
    const contain = (el) => ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'touchstart', 'touchend']
      .forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
    contain(panel); contain(btn);
    // The second half of a double click on ✕ would land on whatever was under the panel, so cover the spot briefly.
    const shield = () => {
      const r = panel.getBoundingClientRect(), s = document.createElement('div');
      s.id = 'z16-shield';
      contain(s);
      s.style.cssText = `position:fixed;z-index:2147483647;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
      document.documentElement.appendChild(s);
      setTimeout(() => s.remove(), 500);
    };
    const toggle = (open) => {
      const show = open === undefined ? panel.style.display !== 'flex' : open;
      panel.style.display = show ? 'flex' : 'none';
      btn.setAttribute('aria-expanded', String(show));
      if (show) { const f = panel.querySelector('summary'); if (f) f.focus(); } else btn.focus();
    };
    // The page shares this DOM, and a hostile page can fake the PAN-OS fingerprint. Only act on real
    // user input, so page scripts can't click Export, Import or Fetch.
    const trusted = (fn) => (e) => { if (e.isTrusted) fn(e); };
    btn.addEventListener('click', trusted(() => toggle()));
    panel.addEventListener('keydown', trusted((e) => { if (e.key === 'Escape') toggle(false); }));
    panel.querySelector('#z16-close').addEventListener('click', trusted(() => { shield(); toggle(false); }));
    const secs = () => [...panel.querySelectorAll('details.z16-sec')];
    const saveOpen = () => { secs().forEach((d) => { cfg.ui.open[d.dataset.sec] = d.open; }); save(); };
    secs().forEach((d) => d.addEventListener('toggle', saveOpen));
    panel.querySelector('#z16-expall').addEventListener('click', trusted(() => secs().forEach((d) => { if (d.style.display !== 'none') d.open = true; })));
    panel.querySelector('#z16-colall').addEventListener('click', trusted(() => secs().forEach((d) => { d.open = false; })));

    // Help tooltips: hover, focus or click. Fixed position, so the panel's scrolling body doesn't cut them off.
    const tip = document.createElement('div');
    tip.id = 'z16-help';
    tip.setAttribute('role', 'tooltip');
    tip.hidden = true;
    panel.appendChild(tip);
    const hideHelp = () => { tip.hidden = true; };
    const showHelp = (q) => {
      tip.textContent = q.dataset.help;
      tip.hidden = false;
      const a = q.getBoundingClientRect(), t = tip.getBoundingClientRect(), above = a.top - t.height - 6;
      tip.style.left = `${Math.max(4, Math.min(a.left + a.width / 2 - t.width / 2, innerWidth - t.width - 4))}px`;
      tip.style.top = `${above >= 4 ? above : a.bottom + 6}px`;
    };
    panel.querySelectorAll('.z16-q').forEach((q) => {
      q.setAttribute('aria-describedby', 'z16-help');
      q.addEventListener('mouseenter', () => showHelp(q));
      q.addEventListener('mouseleave', () => { if (document.activeElement !== q) hideHelp(); });
      q.addEventListener('focus', () => showHelp(q));
      q.addEventListener('blur', hideHelp);
      q.addEventListener('click', trusted(() => { q.focus(); showHelp(q); })); // Safari doesn't focus a clicked button
      // The first Esc closes the tooltip, the next one the panel.
      q.addEventListener('keydown', trusted((e) => { if (e.key === 'Escape' && !tip.hidden) { e.stopPropagation(); hideHelp(); } }));
    });
    panel.querySelector('.z16-body').addEventListener('scroll', hideHelp);

    const on = (id, ev, fn) => { const e = $(id); if (e) e.addEventListener(ev, trusted(fn)); };
    const themeSet = (k, v) => { cfg.theme[k] = v; cfg.theme.preset = 'custom'; save(); syncInputs(); refresh(); };

    on('z16-name', 'input', (e) => { setHost('name', e.target.value.trim()); refresh(); });
    on('z16-env', 'change', (e) => { setHost('env', e.target.value); setHost('envColor', ''); syncInputs(); refresh(); });
    on('z16-envc', 'input', (e) => { setHost('envColor', e.target.value); refresh(); });
    on('z16-ribbon-cb', 'change', (e) => { setHost('ribbon', e.target.checked); refresh(); });

    on('z16-preset', 'change', (e) => {
      const p = PRESETS[e.target.value];
      if (p) { cfg.theme = Object.assign({}, cfg.theme, p, { preset: e.target.value }); delete cfg.theme.label; }
      else cfg.theme.preset = 'custom';
      save(); syncInputs(); refresh();
    });
    on('z16-bg', 'input', (e) => themeSet('bg', e.target.value));
    on('z16-bg2', 'input', (e) => { if (!$('z16-solid').checked) themeSet('bg2', e.target.value); });
    on('z16-solid', 'change', (e) => themeSet('bg2', e.target.checked ? '' : $('z16-bg2').value));
    on('z16-card', 'input', (e) => themeSet('card', e.target.value));
    on('z16-alpha', 'input', (e) => themeSet('cardAlpha', parseFloat(e.target.value)));
    on('z16-text', 'input', (e) => themeSet('text', e.target.value));
    on('z16-accent', 'input', (e) => themeSet('accent', e.target.value));
    on('z16-logostyle', 'change', (e) => themeSet('logo', e.target.value));

    const logoSet = (k, v) => { cfg.logo[k] = v; save(); syncInputs(); refresh(); };
    const status = (msg, kind) => { const s = $('z16-logostatus'); if (s) { s.textContent = msg; s.className = 'z16-hint' + (kind ? ' ' + kind : ''); } };
    const storeBlob = async (blob, srcLabel) => {
      status('Processing...');
      try {
        const raw = await blobToDataUrl(blob);
        const img = await normalizeImage(raw, blob.type || '');
        cfg.logo.img = img; cfg.logo.src = srcLabel; cfg.logo.mode = 'image';
        save(); syncInputs(); refresh();
        status(`Saved (${Math.round(img.length / 1024)} KB).`, 'ok');
      } catch (err) { status(err.message, 'err'); }
    };
    on('z16-logomode', 'change', (e) => logoSet('mode', e.target.value));
    on('z16-logotext', 'input', (e) => { cfg.logo.text = e.target.value; save(); refresh(); });
    on('z16-logosize', 'input', (e) => logoSet('size', parseInt(e.target.value, 10)));
    on('z16-logoaccent', 'change', (e) => logoSet('accent', e.target.checked));
    on('z16-logofile', 'change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      if (!/^image\//.test(f.type)) return status('That is not an image file.', 'err');
      if (f.size > 5 * 1024 * 1024) return status('Source image is over 5 MB.', 'err');
      storeBlob(f, 'upload:' + f.name);
    });
    // Remeber what the user typed instead of reading the box on click, so the page can't swap the URL.
    let logoUrl = '';
    on('z16-logourl', 'input', (e) => { logoUrl = e.target.value.trim(); });
    on('z16-logofetch', 'click', async () => {
      const url = logoUrl;
      status('Downloading...');
      try { await storeBlob(await fetchLogo(url), url); } catch (err) { status(err.message, 'err'); }
    });
    on('z16-logoclear', 'click', () => { cfg.logo.img = ''; cfg.logo.src = ''; cfg.logo.mode = ''; logoUrl = ''; $('z16-logourl').value = ''; save(); syncInputs(); refresh(); status('Cleared. Back to the default logo.'); });
    on('z16-scan', 'change', (e) => themeSet('scan', e.target.checked));
    // Banner color isn't part of presets, so changing it doesn't flip the preset to Custom.
    const bannerSet = (v) => { cfg.theme.bannerText = v; save(); syncInputs(); refresh(); };
    on('z16-bannermatch', 'change', (e) => bannerSet(e.target.checked ? '' : $('z16-bannertext').value));
    on('z16-bannertext', 'input', (e) => bannerSet(e.target.value));

    // Typewriter: toggling or changing settings replays so you can see the result.
    const twSet = (k, v, replay) => { cfg.banner[k] = v; save(); syncInputs(); if (replay) typewriter(); };
    on('z16-twon', 'change', (e) => twSet('type', e.target.checked, true));
    on('z16-twcps', 'input', (e) => twSet('cps', parseInt(e.target.value, 10), false));
    on('z16-twcps', 'change', () => typewriter());
    on('z16-twcaret', 'change', (e) => twSet('caret', e.target.checked, true));
    on('z16-twreplay', 'click', () => typewriter());

    const ioStatus = (msg, kind) => { const s = $('z16-iostatus'); s.textContent = msg; s.className = 'z16-hint ' + kind; };
    on('z16-export', 'click', async () => {
      const io = $('z16-io');
      const out = { z16theme: 1, theme: cfg.theme, logo: cfg.logo, banner: cfg.banner };
      if ($('z16-exphosts').checked) {
        // The page can read the box, so the firewall list never goes in it.
        io.value = '';
        out.hosts = cfg.hosts;
        try { await navigator.clipboard.writeText(JSON.stringify(out, null, 1)); ioStatus('Copied to the clipboard, firewalls included.', 'ok'); }
        catch (e) { ioStatus('The browser blocked clipboard access, so nothing was exported.', 'err'); }
        return;
      }
      out.logo = Object.assign({}, cfg.logo, { src: '' }); // the logo's source URL can name an internal host
      io.value = JSON.stringify(out, null, 1);
      io.select();
      try { await navigator.clipboard.writeText(io.value); ioStatus('Copied to the clipboard. No firewalls included.', 'ok'); }
      catch (e) { ioStatus('No firewalls included. Copy the text above.', 'ok'); }
    });
    on('z16-import', 'click', () => {
      const io = $('z16-io');
      try {
        const d = JSON.parse(io.value);
        if (isObj(d.theme)) cfg.theme = cleanTheme(d.theme);
        if (isObj(d.hosts)) cfg.hosts = Object.assign({}, cfg.hosts, cleanHosts(d.hosts));
        if (isObj(d.banner)) cfg.banner = cleanBanner(d.banner);
        if (isObj(d.logo)) cfg.logo = cleanLogo(d.logo);
        save(); syncInputs(); refresh();
        io.value = 'Imported.';
      } catch (err) { io.value = 'That is not valid theme JSON.'; }
    });

    on('z16-mode', 'change', (e) => { cfg.global.mode = e.target.value; save(); refresh(); });
    on('z16-int', 'input', (e) => { cfg.global.intensity = parseFloat(e.target.value); save(); refresh(); });
    on('z16-sym', 'change', (e) => { cfg.global.symbols = e.target.checked; save(); refresh(); decorateStatus(); });
    on('z16-stripe-cb', 'change', (e) => { cfg.global.stripe = e.target.checked; save(); refresh(); });
    on('z16-keys-cb', 'change', (e) => { cfg.global.keys = e.target.checked; save(); });
    on('z16-charts-cb', 'change', (e) => { cfg.global.charts = e.target.checked; save(); applyCharts(); });
    on('z16-board-cb', 'change', (e) => { cfg.global.board = e.target.checked; save(); applyCharts(); });
    on('z16-accmenu-cb', 'change', (e) => { cfg.global.accMenu = e.target.checked; save(); applyCharts(); });
    on('z16-tapzone', 'input', (e) => { setHost('tapZone', e.target.value.trim()); chartStatus(); });

    syncInputs();
    updateContrast();
  }

  // ================================================================
  //  Navigation keys (main UI only, off by default)
  // ================================================================
  // These only change the page address after the #, the same thing that happens when you click a tab.
  // Nothing here clicks, saves or commits.
  const GO = {
    d: ['Dashboard', 'dashboard'],
    a: ['ACC', 'acc'],
    t: ['Traffic logs', 'monitor', 'monitor/logs/traffic'],
    h: ['Threat logs', 'monitor', 'monitor/logs/threat'],
    p: ['Policies', 'policies', 'policies/security-rulebase'],
    o: ['Objects', 'objects', 'objects/addresses'],
    n: ['Network', 'network', 'network/interfaces'],
    v: ['Device', 'device', 'device/setup']
  };
  let goUntil = 0;
  const hideKeys = () => { const el = document.getElementById('z16-keys'); if (el) el.remove(); return !!el; };
  function showKeys() {
    const el = document.createElement('div');
    el.id = 'z16-keys';
    el.setAttribute('role', 'status');
    el.textContent = Object.keys(GO).map((k) => `g ${k}   ${GO[k][0]}`).join('\n');
    document.documentElement.appendChild(el);
  }
  const isTyping = (el) => !!(el && el.closest && (el.isContentEditable || el.closest('input,textarea,select,#z16-dm-panel')));
  // ExtJS parks closed dialogs off screen or hides them, so check that one is really showing.
  const dialogOpen = () => !!document.getElementById('z16-policy') || [...document.querySelectorAll('.x-window, body > .ext-el-mask')].some((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && getComputedStyle(el).visibility !== 'hidden';
  });
  function onNavKey(e) {
    if (!e.isTrusted || !cfg.global.keys || !active || !fpMain()) return;
    if (e.key === 'Shift') return;
    const armed = Date.now() < goUntil;
    goUntil = 0;
    const closed = hideKeys();
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || isTyping(e.target) || isTyping(document.activeElement) || dialogOpen()) return;
    if (e.key === '?') { if (!closed) showKeys(); return; }
    const k = e.key.toLowerCase();
    if (armed && Object.prototype.hasOwnProperty.call(GO, k)) {
      // Keep whichever vsys is selected. If the address doesn't look the way we expect, leave it alone.
      const m = location.hash.match(/^#[\w-]+::([^:]*)/);
      if (!m) return;
      e.preventDefault(); e.stopPropagation();
      const [, tab, page] = GO[k];
      location.hash = `#${tab}::${m[1]}${page ? '::' + page : ''}`;
    } else if (k === 'g') goUntil = Date.now() + 1500;
  }
  document.addEventListener('keydown', onNavKey, true);

  // ==================================================================
  //  Page bridge
  // ==================================================================
  // sonap runs apart from the page's own JavaScript, so it can't see ExtJS. This one function is copied into
  // the page to read chart data, to run log searches through the stock search box and to add View in ACC to the
  // rule dropdowns. It can't use anything else in this file, and it is never handed your settings. It only goes
  // in while a chart setting or View in ACC is on.
  // Messages go both ways as JSON strings on DOM events.
  function pageBridge(chan) {
    'use strict';
    const send = (m) => document.dispatchEvent(new CustomEvent(chan + '-out', { detail: JSON.stringify(m) }));
    // Stale components stay registered, so callers also have to check that the element is on the page.
    const comps = () => window.Ext.ComponentMgr.all.items.slice();
    const domOf = (c) => { const e = c && (c.getEl ? c.getEl() : c.el); return (e && (e.dom || e)) || null; };
    const shown = (el) => {
      if (!el || !el.isConnected) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
    };
    const clean = (t) => String(t || '').replace(/<[^>]*>/g, '').trim();
    const norm = (t) => String(t).toLowerCase().replace(/[^a-z0-9]/g, '');

    // --- Dashboard treemaps ---
    // The ACC has treemaps too, so go by the widget title. The component that owns the treemap has no title and
    // no ownerCt, so start from the widget box around it. The title is a few levels up, on the portlet.
    const KINDS = { 'Top Applications': 'top', 'Top High Risk Applications': 'risk' };
    const kindOf = (host) => {
      const box = host.closest('.dashboard_widget');
      for (let p = box && box.id && window.Ext.getCmp(box.id); p; p = p.ownerCt) {
        const t = clean(p.title);
        if (t) { if (KINDS[t]) return KINDS[t]; break; }
      }
      const portlet = host.closest('.x-portlet');
      const head = portlet && portlet.querySelector('.x-panel-header-text');
      return (head && KINDS[clean(head.textContent)]) || '';
    };
    let nextId = 1;
    const widgets = () => {
      const byHost = new Map();
      let unmatched = 0;
      comps().forEach((c) => {
        const jit = c.jitTreeMap;
        if (!jit || !jit.canvas) return;
        const el = jit.canvas.getElement();
        // A refresh leaves the old treemap components registered, so skip any that are off the page.
        if (!el || !el.isConnected) return;
        const host = el.closest('.js_treemap');
        if (!host) return;
        const kind = kindOf(host);
        if (!kind) { if (shown(host)) unmatched++; return; }
        if (!host.hasAttribute('data-z16-host')) host.setAttribute('data-z16-host', String(nextId++));
        const nodes = jit.graph && jit.graph.nodes;
        const rows = nodes ? Object.values(nodes).map((n) => n && n.data && n.data.dataObject).filter((d) => d && d.app)
          .map((d) => ({ app: d.app, risk: d['risk-of-app'], bytes: d.bytes, sessions: d.sessions, threats: d.nthreats })) : null;
        byHost.set(host, { id: host.getAttribute('data-z16-host'), kind, rows });
      });
      return { list: [...byHost.values()], unmatched: /^#?(dashboard|$)/i.test(location.hash) ? unmatched : 0 };
    };
    // --- ACC ---
    // The tab's cards, the filters in force and the filter definitions, all read again on every pass because
    // the grids are thrown away and rebuilt whenever they load.
    const listOf = (x) => (!x ? [] : Array.isArray(x) ? x : Array.isArray(x.items) ? x.items : []);
    // Values can be plain, lists, or objects like { '@cc': .., text: .. }. An empty rule is [].
    const text = (v) => {
      if (v === null || v === undefined) return '';
      if (Array.isArray(v)) return v.map(text).filter(Boolean).join(', ');
      if (typeof v === 'object') return text(v.text !== undefined ? v.text : v['#text'] !== undefined ? v['#text'] : v['@name'] !== undefined ? v['@name'] : v['@cc']);
      return String(v);
    };
    // A country is shown by name but filtered by its code.
    const filterValue = (v) => (v && typeof v === 'object' && !Array.isArray(v) && v['@cc'] ? String(v['@cc']) : text(v));
    const isNegated = (v) => v === true || /^(1|yes|true|not)$/i.test(String(v));
    const titleOf = (el) => {
      for (let e = el.closest('.x-panel'); e; e = e.parentElement && e.parentElement.closest('.x-panel')) {
        const h = e.querySelector(':scope > .x-panel-header');
        const t = h && clean((h.querySelector('.x-panel-header-text') || h).textContent);
        if (t) return t;
      }
      return '';
    };
    const seenObjs = new WeakMap();
    let objSeq = 0;
    const objId = (o) => { if (!seenObjs.has(o)) seenObjs.set(o, ++objSeq); return seenObjs.get(o); };
    const tag = (name, el) => {
      document.querySelectorAll(`[${name}]`).forEach((e) => { if (e !== el) e.removeAttribute(name); });
      if (el && !el.hasAttribute(name)) el.setAttribute(name, '1');
    };
    const onAcc = () => /^#?acc(::|$)/i.test(location.hash);
    const filterPanel = (list) => {
      const Cls = window.Pan && window.Pan.acc2 && window.Pan.acc2.ACCFilterPanel;
      if (!Cls) throw new Error('no ACC filter panel class');
      return list.find((c) => c instanceof Cls && shown(domOf(c))) || null;
    };
    const activeFilters = (panel) => {
      const st = panel.getStore ? panel.getStore() : panel.store, out = [];
      for (let i = 0; i < st.getCount(); i++) out.push(st.getAt(i));
      return out;
    };
    // Definitions come from the panel's own Add menus: { key, display, logtype, vtype } sits on the items.
    const filterDefs = (panel) => {
      const defs = {};
      const walk = (item, depth) => {
        if (!item || typeof item !== 'object' || depth > 6) return;
        [item, item.initialConfig, item.filter, item.data].forEach((o) => {
          if (o && typeof o.key === 'string' && o.logtype !== undefined && !defs[o.key]) {
            defs[o.key] = { key: o.key, display: o.display || clean(o.text || item.text) || o.key, logtype: o.logtype, vtype: o.vtype };
          }
        });
        if (item.menu) listOf(item.menu.items || item.menu).forEach((x) => walk(x, depth + 1));
        listOf(item.items).forEach((x) => walk(x, depth + 1));
      };
      const bar = panel.getBottomToolbar();
      if (bar) listOf(bar.items).forEach((x) => walk(x, 0));
      return defs;
    };
    const addTo = (panel, f) => panel.addFilter({ key: f.key, name: f.key, display: f.display, logtype: f.logtype, vtype: f.vtype, value: f.value, negate: !!f.negate });
    const matches = (d, f) => d.key === f.key && filterValue(d.value) === String(f.value) && isNegated(d.negate) === !!f.negate;
    // There is no "remove one", so clear and put the others back. Events stay off until the last one, so the
    // ACC runs one query instead of one each.
    const removeFrom = (panel, f) => {
      const all = activeFilters(panel).map((r) => Object.assign({}, r.data));
      const keep = all.filter((d) => !matches(d, f));
      if (keep.length === all.length) return;
      if (!keep.length) { panel.clearFilter(); return; }
      keep.forEach((d) => { d.negate = isNegated(d.negate); });
      keep.sort((a, b) => b.negate - a.negate); // excludes first, so they are checked before any query runs
      let flipped = false;
      panel.clearFilterNoEvt();
      panel.suspendEvents(false);
      try {
        keep.forEach((d, i) => {
          if (i === keep.length - 1) panel.resumeEvents();
          addTo(panel, d);
          const rec = activeFilters(panel).find((r) => r.data.key === d.key && filterValue(r.data.value) === filterValue(d.value));
          if (rec && isNegated(rec.data.negate) !== d.negate) { rec.set('negate', d.negate); if (i === keep.length - 1) flipped = true; }
        });
      } finally { panel.resumeEvents(); }
      if (flipped || activeFilters(panel).length !== keep.length) send({ op: 'acc-note', code: 'readd' });
    };
    const accDo = (m) => {
      const panel = onAcc() && filterPanel(comps());
      if (!panel) return;
      if (m.act === 'clear') panel.clearFilter();
      else if (m.act === 'remove') removeFrom(panel, m);
      else if (m.act === 'add') {
        const def = filterDefs(panel)[m.key];
        if (def && !activeFilters(panel).some((r) => matches(r.data, m))) addTo(panel, Object.assign({}, def, { value: String(m.value) }));
      }
    };

    // Threat and URL filters flip the stock cards to a single "count" metric and leave them there. Remember which
    // metric each card had while no filter was on, and pick it again on the card's own radio once they're gone.
    const metricWas = new Map();
    let hadFilters = false, restoreUntil = 0, clicked = null;
    const metricRadios = (area) => [...area.querySelectorAll('input[type=radio]')].filter(shown).map((r) => {
      const lab = (r.id && document.querySelector(`label[for="${CSS.escape(r.id)}"]`)) || r.closest('label') || r.nextElementSibling;
      return { r, card: titleOf(r), label: clean((lab && lab.textContent) || r.value).toLowerCase() };
    }).filter((x) => x.card && /^(bytes|sessions|threats|content|urls)\b/.test(x.label));
    const keepMetrics = (tab, area, filtered) => {
      if (filtered) { hadFilters = true; restoreUntil = 0; return; }
      if (hadFilters) { hadFilters = false; restoreUntil = Date.now() + 30000; clicked = new Set(); }
      metricRadios(area).forEach((x) => {
        const k = `${tab}|${x.card}`;
        if (Date.now() > restoreUntil) { if (x.r.checked) metricWas.set(k, x.label); return; }
        if (metricWas.get(k) === x.label && !clicked.has(k)) { clicked.add(k); if (!x.r.checked) x.r.click(); }
      });
    };

    const timeline = () => {
      const H = window.Highcharts;
      const pick = (c, n) => (c.series || []).find((s) => [s.name, s.options && s.options.id, s.options && s.options.name].some((x) => norm(x) === n));
      const chart = H && (H.charts || []).find((c) => c && shown(c.container) && pick(c, 'bytessent') && pick(c, 'bytesreceived'));
      if (!chart) return null;
      const sent = pick(chart, 'bytessent'), recv = pick(chart, 'bytesreceived');
      const cats = recv.xAxis && recv.xAxis.categories, xs = (recv.xData || []).slice(0, 2000);
      const bySent = new Map((sent.xData || []).map((x, i) => [x, sent.yData[i]]));
      const span = xs.length > 1 ? xs[xs.length - 1] - xs[0] : 0;
      // Highcharts formats the time, so the labels agree with the stock chart's time zone.
      const label = (x) => (cats ? text(cats[x]) : H.dateFormat(span > 864e5 ? '%m-%d %H:%M' : '%H:%M', x));
      let labels = xs.map(label);
      // The ACC labels its points with text like "2026/01/31 19:45:00". Keep the time, and the date if it spans days.
      const parts = labels.map((t) => t.match(/^(\d{4})[\/-](\d\d)[\/-](\d\d)[ T](\d\d):(\d\d)/));
      if (parts.length && parts.every(Boolean)) {
        const at = (p) => Date.UTC(p[1], p[2] - 1, p[3], p[4], p[5]);
        const days = at(parts[parts.length - 1]) - at(parts[0]) > 864e5;
        labels = parts.map((p) => `${days ? `${p[2]}-${p[3]} ` : ''}${p[4]}:${p[5]}`);
      }
      return { el: chart.container, pts: xs.map((x, i) => [labels[i], Math.abs(Number(recv.yData[i]) || 0), Math.abs(Number(bySent.get(x)) || 0)]) };
    };
    const timeRange = (list) => {
      for (const c of list) {
        if (typeof c.getValue !== 'function' || !shown(domOf(c))) continue;
        let v = '';
        try { v = c.getValue(); } catch (e) { continue; }
        if (typeof v === 'string' && /^(last[- ]|custom$)/i.test(v)) return v.trim().toLowerCase().replace(/\s+/g, '-').replace(/-hours$/, '-hrs');
      }
      return '';
    };
    // true or false if a loaded Monitor tree settles it, null if there's no way to tell yet.
    const hasLog = (list, type) => {
      let sure = null;
      const isNode = (n, t) => [n.id, n.text, n.attributes && n.attributes.itemId, n.attributes && n.attributes.href].some((x) => typeof x === 'string' && norm(x).endsWith(t));
      list.forEach((c) => {
        if (c.itemId && norm(c.itemId) === 'monitorlogs' + norm(type)) sure = true;
        if (sure || typeof c.getRootNode !== 'function') return;
        const root = c.getRootNode();
        const stack = root ? [root] : [];
        let logs = false;
        while (stack.length) {
          const n = stack.pop();
          if (isNode(n, norm(type))) { sure = true; return; }
          if (isNode(n, 'logstraffic')) logs = true;
          stack.push(...(n.childNodes || []));
        }
        if (logs) sure = false;
      });
      return sure;
    };

    const holds = (el, x) => !!x && el.contains(x);
    const acc = () => {
      if (!onAcc()) { tag('data-z16-acc', null); tag('data-z16-tabs', null); return { on: false }; }
      const list = comps();
      const strip = [...document.querySelectorAll('.x-tab-strip')].find((s) => shown(s) && /activity/i.test(s.textContent)) || null;
      tag('data-z16-tabs', strip);
      const cur = strip && strip.querySelector('.x-tab-strip-active');
      const tab = cur ? clean(cur.textContent) : '';
      const panel = filterPanel(list);
      if (!panel) return { on: true, tab, missing: 'panel' };
      const pd = domOf(panel);
      const line = timeline();
      const grids = list.filter((c) => typeof c.getStore === 'function' && typeof c.getView === 'function' && shown(domOf(c)) && !pd.contains(domOf(c)) && c !== panel
        && !domOf(c).closest('.x-window, .x-menu, .x-layer, #headerPanel, #footerPanel'));
      // The card area is the biggest box around the cards that leaves out the filters, tabs, header and footer.
      const inner = grids.map(domOf).concat(line ? [line.el] : []);
      let area = document.querySelector('[data-z16-acc]');
      if (inner.length) {
        const no = [pd, strip, document.getElementById('headerPanel'), document.getElementById('footerPanel')];
        area = inner[0].parentElement;
        while (area && !inner.every((e) => area.contains(e))) area = area.parentElement;
        while (area && area.parentElement && area.parentElement !== document.body && !no.some((e) => holds(area.parentElement, e))) area = area.parentElement;
        if (!area || area === document.body || no.some((e) => holds(area, e))) { tag('data-z16-acc', null); return { on: true, tab, missing: 'area' }; }
      }
      if (!shown(area)) area = null;
      tag('data-z16-acc', area);

      const filters = activeFilters(panel).map((r) => ({
        key: String(r.data.key), display: clean(r.data.display) || String(r.data.key), value: filterValue(r.data.value), label: text(r.data.value), negate: isNegated(r.data.negate)
      }));
      if (area) keepMetrics(tab, area, filters.length > 0);

      const titles = {};
      const cards = grids.map((g) => {
        const st = g.getStore(), dom = domOf(g);
        const fields = listOf(st.fields && st.fields.keys);
        const title = titleOf(dom) || 'Untitled';
        titles[title] = (titles[title] || 0) + 1;
        const n = Math.min(st.getCount(), 12), rows = [];
        // The rendered cell carries the resolved hostname when the stock card shows one.
        const name = fields.includes('filename') ? 'filename' : fields[0];
        const cm = g.getColumnModel && g.getColumnModel(), view = g.getView();
        let col = -1;
        for (let i = 0; cm && i < cm.getColumnCount(); i++) if (cm.getDataIndex(i) === name) col = i;
        for (let i = 0; i < n; i++) {
          const d = st.getAt(i).data, cells = {};
          fields.forEach((f) => { cells[f] = text(d[f]); });
          let cell = '';
          if (col >= 0) { try { cell = clean(view.getCell(i, col).textContent); } catch (e) {} }
          rows.push({ cells, value: filterValue(d[name]), host: text(d['resolved-' + name]) || cell });
        }
        return { title: titles[title] > 1 ? `${title} (${titles[title]})` : title, name, fields, rows, gen: `${objId(st)}:${n ? objId(st.getAt(0)) : 0}` };
      });
      return {
        on: true, tab, area: !!area, cards, filters, defs: Object.keys(filterDefs(panel)), range: timeRange(list),
        line: line && line.pts, dns: hasLog(list, 'dns-security')
      };
    };

    let timer = null, want = {};
    const attempt = (op, bad, fn) => { try { send(Object.assign({ op }, fn())); } catch (e) { send({ op: bad, msg: String((e && e.message) || e) }); } };
    const tick = () => {
      if (document.hidden) return;
      if (want.charts) attempt('widgets', 'fail', widgets);
      if (want.acc) attempt('acc', 'acc-fail', acc);
    };
    const untag = (...names) => names.forEach((n) => document.querySelectorAll(`[${n}]`).forEach((el) => el.removeAttribute(n)));

    // --- Log search ---
    let endJob = null;
    const inside = (c, ct) => { for (let p = c; p; p = p.ownerCt) if (p === ct) return true; return false; };
    // Only the traffic and threat itemIds are known for sure. The rest go by the route name, or a longer form of it.
    const logIds = new Set();
    const findLog = (type) => {
      const wanted = 'monitorlogs' + norm(type);
      const inputs = [...document.querySelectorAll('input[name="query"]')].filter(shown);
      if (!inputs.length) return null;
      const list = comps();
      for (const input of inputs) {
        const field = list.find((c) => typeof c.setValue === 'function' && domOf(c) === input);
        for (let p = field; p; p = p.ownerCt) {
          const id = norm(p.itemId || '');
          if (id.startsWith('monitorlogs')) logIds.add(String(p.itemId));
          if (id === wanted || (type === 'url' && id.startsWith(wanted))) {
            const grid = list.find((c) => typeof c.getStore === 'function' && typeof c.getView === 'function' && inside(c, p) && shown(domOf(c)));
            if (grid) return { field, grid, store: grid.getStore() };
          }
        }
      }
      return null;
    };
    const jump = (m) => {
      if (endJob) endJob();
      if (endView) endView();
      logIds.clear();
      const type = String(m.type), query = String(m.query), match = m.match || {};
      const vsys = (location.hash.match(/^#[\w-]+::([^:]+)/) || [])[1] || 'vsys1';
      let log = null, phase = 'find', since = Date.now(), loads = 0, before = '', emptySince = 0, dimmed = null;
      const onLoad = () => { loads++; };
      const count = () => log.store.getCount();
      const sig = () => { const r = count() && log.store.getAt(0); return count() + ':' + (r ? r.id : ''); };
      const filtered = () => {
        for (let i = 0; i < Math.min(count(), 20); i++) {
          const d = log.store.getAt(i).data || {};
          // A column we can't read is no evidence either way, so only a readable mismatch counts.
          if (Object.keys(match).some((k) => typeof d[k] === 'string' && d[k] !== match[k])) return false;
        }
        return true;
      };
      const poll = setInterval(() => { try { step(); } catch (e) { finish('timeout'); } }, 250);
      const end = () => {
        clearInterval(poll);
        if (log) log.store.un('load', onLoad);
        if (dimmed) dimmed.removeAttribute('data-z16-dim');
        if (endJob === end) endJob = null;
      };
      const finish = (state) => { end(); send({ op: 'jump', state, saw: phase === 'find' ? [...logIds] : [] }); };
      const step = () => {
        const waited = Date.now() - since;
        if (!location.hash.toLowerCase().includes('monitor/logs/' + type)) return finish('done'); // the user went elsewhere
        if (phase === 'find') {
          log = findLog(type);
          if (log) { log.store.on('load', onLoad); phase = 'settle'; since = Date.now(); before = sig(); }
          else if (waited > 30000) finish('timeout');
        } else if (phase === 'settle') {
          // A query sent during the first load gets overwritten by it. Wait for that load, for rows that
          // were already there and are holding still, or for 12 seconds.
          if (sig() !== before) { before = sig(); if (!loads) since = Date.now(); }
          if (!(loads || (count() && waited > 1000) || waited > 12000)) return;
          loads = 0; before = sig(); phase = 'wait'; since = Date.now();
          dimmed = domOf(log.grid);
          dimmed.setAttribute('data-z16-dim', '1');
          send({ op: 'jump', state: 'filtering' });
          log.field.setValue(query);
          log.field.fireEvent('specialkey', log.field, { getKey: () => 13, stopEvent() {}, preventDefault() {} });
        } else {
          if (waited > 30000) return finish('timeout');
          if (!loads && sig() === before) return;
          if (count()) { emptySince = 0; if (filtered()) finish('done'); return; }
          // No rows can be the real answer or a grid that is still being cleared, so give it a moment.
          if (!emptySince) emptySince = Date.now();
          if (loads && Date.now() - emptySince > 2000) finish('done');
        }
      };
      endJob = end;
      send({ op: 'jump', state: 'opening' });
      location.hash = `#monitor::${vsys}::monitor/logs/${type}`;
    };

    // --- View in ACC, on the rule dropdowns ---
    // PAN-OS makes one menu per column the first time it is needed and shares it between every value in that column.
    const RULE_COLS = {
      7: { key: 'src', display: 'Source Address', field: /source|src/i },
      14: { key: 'dst', display: 'Destination Address', field: /dest|dst/i },
      16: { key: 'app', display: 'Application', field: /app/i }
    };
    const menus = new Map(); // menu -> { colId, item, sep, pick, off }
    let menuOn = false, hovered = {}, endView = null;
    const onRules = () => /policies\/security-rulebase/i.test(location.hash);
    const onHover = (e) => {
      const td = e.target.closest && e.target.closest('td[class*="x-grid3-td-"]');
      const id = td && (td.className.match(/x-grid3-td-(\S+)/) || [])[1];
      if (!id || !Object.prototype.hasOwnProperty.call(RULE_COLS, id)) return;
      const wrap = e.target.closest('.x-draggable');
      let em = e.target.closest('em.x-hyperlink') || (wrap && td.contains(wrap) && wrap.querySelector('em.x-hyperlink'));
      if (!em) {
        // Between values. Keep the last one from this cell, but never one from another rule.
        if (hovered[id] && hovered[id].td === td) return;
        const all = td.querySelectorAll('em.x-hyperlink');
        if (all.length === 1) em = all[0];
      }
      const box = em && (em.closest('.x-draggable') || em);
      const icon = box ? [box, ...box.querySelectorAll('*')].map((x) => `${x.getAttribute('class') || ''} ${x.getAttribute('src') || ''}`).join(' ') : '';
      hovered[id] = { td, grid: td.closest('.x-grid3'), value: (em || td).textContent.trim(), exact: !!em, group: /group|filter/i.test(icon), object: /\baddresses\.png/i.test(icon) };
    };
    // Other rulebases number their columns differently, so this is for the Security rules only. Check what the column
    // holds too, in case a PAN-OS version moves them.
    const columnOk = (colId, pick) => {
      if (!onRules()) return false;
      let field = '';
      try {
        const grid = pick && pick.grid && comps().find((c) => typeof c.getColumnModel === 'function' && domOf(c) && domOf(c).contains(pick.grid));
        const cm = grid && grid.getColumnModel();
        const at = cm ? cm.getIndexById(String(colId)) : -1;
        if (at >= 0) field = String(cm.getDataIndex(at) || '');
      } catch (e) {}
      if (!field) return true;
      return RULE_COLS[colId].field.test(field) && !/transl|zone|user|hip|device|interface/i.test(field);
    };
    const isIp = (v) => {
      const [ip, mask, more] = v.split('/');
      if (more !== undefined || (mask !== undefined && !/^\d{1,3}$/.test(mask))) return false;
      const four = /^\d{1,3}(\.\d{1,3}){3}$/.test(ip) && ip.split('.').every((n) => Number(n) < 256);
      const six = /^[0-9a-f:.]+$/i.test(ip) && ip.split(':').length > 2;
      return (four && Number(mask || 0) <= 32) || (six && Number(mask || 0) <= 128);
    };
    // Why a value can't be used, or '' if it can.
    const whyNot = (colId, pick) => {
      if (!pick || !pick.value) return 'Point at a value first';
      if (/^any$/i.test(pick.value)) return 'Any matches everything, so there is nothing to filter on';
      if (!pick.exact) return 'Point at a single value first';
      if (RULE_COLS[colId].key === 'app') return pick.group ? 'The ACC filters on single applications, not groups or filters' : '';
      // The ACC looks up address objects by name. Their icon is how PAN-OS tells them from groups, regions and lists.
      return pick.object || isIp(pick.value) ? '' : 'Only IP addresses and address objects work, not groups, regions or lists';
    };
    const has = (menu, item) => !!item && listOf(menu.items).includes(item);
    const addItem = (menu, st) => {
      if (has(menu, st.item)) return;
      if (has(menu, st.sep)) menu.remove(st.sep, true);
      st.sep = [].concat(menu.add('-'))[0];
      st.item = [].concat(menu.add({ text: 'View in ACC', handler: () => {
        const pick = st.pick;
        if (!menuOn || whyNot(st.colId, pick)) return;
        try { viewInAcc(RULE_COLS[st.colId], pick.value); } catch (e) { if (endView) endView(); send({ op: 'view', state: 'timeout' }); }
      } }))[0];
      if (menu.doLayout) menu.doLayout();
    };
    const dress = (menu, st) => {
      addItem(menu, st);
      const ok = columnOk(st.colId, st.pick), why = whyNot(st.colId, st.pick);
      st.item.setVisible(ok);
      if (st.sep && st.sep.setVisible) st.sep.setVisible(ok);
      st.item.setDisabled(!!why);
      const dom = domOf(st.item);
      if (dom) dom.title = why;
    };
    const guardMenu = (fn) => { try { fn(); } catch (e) { stopMenus(); send({ op: 'menu-fail', msg: String((e && e.message) || e) }); } };
    const onNewComp = (i, c) => {
      const id = c && (String(c.id).match(/^columnaction-(\d+)$/) || [])[1];
      if (!id || !Object.prototype.hasOwnProperty.call(RULE_COLS, id) || menus.has(c)) return;
      // The mouse can cross other values on its way to the menu, so the value is fixed when the menu opens.
      const st = { colId: id, item: null, sep: null, pick: hovered[id] };
      menus.set(c, st);
      const before = () => { st.pick = hovered[id]; guardMenu(() => dress(c, st)); };
      const show = () => guardMenu(() => dress(c, st));
      const gone = () => { menus.delete(c); };
      st.off = () => { c.un('beforeshow', before); c.un('show', show); c.un('destroy', gone); };
      // A component registers before it has finished building itself, so wait for that.
      setTimeout(() => {
        if (!menuOn || menus.get(c) !== st || c.isDestroyed) return;
        guardMenu(() => {
          c.on('beforeshow', before); c.on('show', show); c.on('destroy', gone);
          dress(c, st);
          // It is usually open by now, and its shadow was drawn for the shorter menu.
          const el = c.getEl && c.getEl();
          if (el && el.sync && shown(domOf(c))) el.sync(true);
        });
      }, 0);
    };
    const startMenus = () => {
      if (menuOn) return;
      menuOn = true;
      document.addEventListener('mouseover', onHover, true);
      window.Ext.ComponentMgr.all.on('add', onNewComp);
      comps().forEach((c) => onNewComp(0, c));
    };
    function stopMenus() {
      if (endView) endView();
      if (!menuOn) return;
      menuOn = false;
      document.removeEventListener('mouseover', onHover, true);
      window.Ext.ComponentMgr.all.un('add', onNewComp);
      menus.forEach((st, menu) => {
        try {
          st.off();
          [st.item, st.sep].forEach((x) => { if (has(menu, x)) menu.remove(x, true); });
          if (menu.doLayout) menu.doLayout();
        } catch (e) {}
      });
      menus.clear();
      hovered = {};
    }
    // The class can be missing until the ACC has loaded its code.
    const accPanel = () => {
      const list = comps();
      try { return filterPanel(list); } catch (e) { return list.find((c) => c.xtype === 'acc-filterpanel' && shown(domOf(c))) || null; }
    };
    // Which cards are on the page, as one string, or '' while there are none.
    const cardSig = (panel) => comps().filter((c) => typeof c.getStore === 'function' && typeof c.getView === 'function' && c !== panel
      && shown(domOf(c)) && !domOf(panel).contains(domOf(c)) && !domOf(c).closest('.x-window, .x-menu, .x-layer, #headerPanel, #footerPanel')).map(objId).join();
    const viewInAcc = (col, value) => {
      if (endJob) endJob();
      if (endView) endView();
      const at = location.hash.match(/^#[\w-]+::([^:]*)/);
      if (!at) { send({ op: 'view', state: 'timeout' }); return; }
      const since = Date.now();
      let panel = null, seenAt = 0, setAt = 0, tries = 0, cards = '', stillSince = 0;
      const poll = setInterval(() => { try { step(); } catch (e) { finish('refused'); } }, 250);
      const end = () => { clearInterval(poll); if (endView === end) endView = null; };
      const finish = (state) => { end(); send({ op: 'view', state }); };
      const isSet = () => activeFilters(panel).some((r) => (r.data.key || r.data.name) === col.key && !isNegated(r.data.negate));
      const apply = () => {
        // The second one is where the ACC's own cell filters get theirs.
        const utils = window.Pan && window.Pan.acc2 && window.Pan.acc2.utils;
        const def = filterDefs(panel)[col.key] || (utils && utils.getFilterOptionByKey && utils.getFilterOptionByKey(col.key)) || { key: col.key, display: col.display, logtype: 'trsum' };
        // Clear without events, so the ACC runs one query for the new filter and none for the empty one.
        if (panel.clearFilterNoEvt) panel.clearFilterNoEvt(); else panel.clearFilter();
        addTo(panel, Object.assign({}, def, { key: col.key, value }));
        tries++; setAt = Date.now();
        if (!isSet()) { panel.clearFilter(); finish('refused'); }
      };
      const step = () => {
        if (!onAcc()) return finish('done'); // the user went elsewhere
        const now = accPanel();
        if (!now || now !== panel) {
          panel = now; seenAt = Date.now(); setAt = 0; cards = ''; stillSince = 0;
          if (Date.now() - since > 30000) finish('timeout');
          return;
        }
        // A filter added while the ACC is still building its cards can leave the page blank. Wait until the cards
        // are there and have stopped changing, or for 15 seconds.
        if (!setAt) {
          const sig = cardSig(panel);
          if (sig !== cards) { cards = sig; stillSince = Date.now(); }
          if ((sig && Date.now() - stillSince > 1500) || Date.now() - seenAt > 15000) apply();
          return;
        }
        // The ACC can still be loading and put its own filters back over ours, so watch it for a bit.
        if (!isSet()) { if (tries < 2) apply(); else finish('refused'); return; }
        if (Date.now() - setAt > 2000) finish('done');
      };
      endView = end;
      send({ op: 'view', state: 'opening' });
      location.hash = `#acc::${at[1]}`;
    };

    document.addEventListener(chan + '-in', (e) => {
      let m;
      try { m = JSON.parse(e.detail); } catch (err) { return; }
      if (m.op === 'ping') send({ op: 'ready' });
      else if (m.op === 'start') {
        want = { charts: !!m.charts, acc: !!m.acc };
        if (!want.charts) untag('data-z16-host');
        if (!want.acc) untag('data-z16-acc', 'data-z16-tabs');
        clearInterval(timer);
        if (want.charts || want.acc) { timer = setInterval(tick, 1000); tick(); }
        if (m.menu) guardMenu(startMenus); else stopMenus();
      } else if (m.op === 'acc-do') { try { accDo(m); } catch (err) { send({ op: 'acc-fail', msg: String((err && err.message) || err) }); } }
      else if (m.op === 'jump') { try { jump(m); } catch (err) { if (endJob) endJob(); send({ op: 'jump', state: 'timeout' }); } }
      else if (m.op === 'stop') {
        clearInterval(timer);
        if (endJob) endJob();
        stopMenus();
        untag('data-z16-host', 'data-z16-acc', 'data-z16-tabs');
      }
    });
    send({ op: 'ready' });
  }

  // The page can see and forge these messages, so treat what comes back as untrusted data.
  const bridge = {
    chan: 'z16-' + Math.random().toString(36).slice(2), ready: false, onmessage: null,
    send(m) { document.dispatchEvent(new CustomEvent(this.chan + '-in', { detail: JSON.stringify(m) })); },
    // Calls back with true once the page side answers, or false if the page's CSP keeps it out.
    open(cb) {
      if (this.ready) return cb(true);
      // Two features can ask at once. Only put the code in once.
      if (this.waiting) { this.waiting.push(cb); return; }
      if (!this.listening) {
        this.listening = true;
        document.addEventListener(this.chan + '-out', (e) => {
          let m;
          try { m = JSON.parse(e.detail); } catch (err) { return; }
          if (!isObj(m)) return;
          if (m.op === 'ready') this.ready = true; else if (this.onmessage) this.onmessage(m);
        });
      }
      const code = `(${pageBridge})(${JSON.stringify(this.chan)});`;
      try {
        const s = document.createElement('script');
        s.textContent = code;
        document.documentElement.appendChild(s);
        s.remove();
      } catch (e) {}
      if (this.ready) return cb(true);
      try { if (typeof GM_addElement === 'function') GM_addElement(document.documentElement, 'script', { textContent: code }); } catch (e) {}
      const t0 = Date.now();
      this.waiting = [cb];
      const wait = setInterval(() => {
        if (!this.ready && Date.now() - t0 < 2000) return;
        clearInterval(wait);
        const list = this.waiting;
        this.waiting = null;
        list.forEach((f) => f(this.ready));
      }, 100);
    }
  };

  // ==================================================================
  //  Chart pieces
  // ==================================================================
  // These sit inside <body>, which dark mode inverts, so every color here is the light-mode one.
  const CHART_CSS = `
    .z16-ch, .z16-ch *, .z16-bd, .z16-bd *, #z16-tip, #z16-jump, #z16-jump * { box-sizing:border-box !important; }
    .z16-ch { position:relative; width:100%; height:300px; padding:4px 8px 6px; background:#fff; color:#1f262e; font:12px/1.3 Arial,sans-serif;
      text-align:left; overflow:hidden; display:flex; flex-direction:column; }
    .z16-ch.z16-ch-stock { height:30px; }
    .z16-ch-ctl { display:flex; flex:0 0 22px; align-items:center; gap:8px; white-space:nowrap; }
    .z16-ch-views { margin-left:auto; }
    .z16-seg { display:inline-flex; border:1px solid #aab2bc; border-radius:5px; overflow:hidden; }
    :is(.z16-ch, .z16-bd) button, #z16-jump button { margin:0; padding:0 7px; height:20px; border:0; background:#fff; color:#3d4752; font:11px/20px Arial,sans-serif; cursor:pointer; }
    .z16-seg button + button { border-left:1px solid #aab2bc; }
    :is(.z16-ch, .z16-bd) button.z16-solo, #z16-jump button { border:1px solid #aab2bc; border-radius:5px; line-height:18px; }
    :is(.z16-ch, .z16-bd) button:hover, #z16-jump button:hover { background:#eef1f5; }
    :is(.z16-ch, .z16-bd) button[aria-pressed=true] { background:#dbe8f8; color:#0d3b70; font-weight:bold; }
    .z16-ch-body { flex:1 1 auto; min-height:0; padding-top:4px; overflow:hidden; }
    .z16-ch-empty { padding-top:100px; text-align:center; color:#56606c; }
    .z16-row { display:grid; grid-template-columns:18px minmax(70px,34%) 1fr 62px; align-items:center; gap:8px; height:23px; padding:0 4px; border-radius:4px; }
    .z16-row[role=button], .z16-dot, .z16-map.z16-over { cursor:pointer; }
    .z16-row[role=button]:hover { background:#eef1f5; }
    .z16-row-name { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .z16-row-val { text-align:right; font-variant-numeric:tabular-nums; }
    .z16-row-bar { height:10px; }
    .z16-row-bar i { display:block; height:100%; min-width:2px; background:#2a78d6; border-radius:0 4px 4px 0; }
    .z16-row-other { color:#56606c; }
    .z16-chip { display:inline-block; min-width:18px; height:16px; padding:0 4px; border-radius:4px; font:bold 11px/16px Arial,sans-serif; text-align:center; }
    :is(.z16-ch, .z16-bd) :focus-visible, #z16-jump :focus-visible { outline:2px solid #0b65c2; outline-offset:-2px; }
    .z16-map { display:block; }
    .z16-map text { font:11px Arial,sans-serif; fill:#1f262e; pointer-events:none; }
    .z16-map .z16-ax { fill:#56606c; font-size:10px; }
    .z16-map .z16-grid { stroke:#e3e7ec; stroke-width:1; }
    .z16-map .z16-lead { stroke:#8b949f; stroke-width:1; }
    .z16-map .z16-dot { outline:none; }
    .z16-map .z16-dot text { font-weight:bold; font-size:10px; text-anchor:middle; }
    .z16-map .z16-dot:focus-visible circle, .z16-map .z16-dot.z16-hot circle { stroke:#0b65c2; stroke-width:3; }
    #z16-tip { position:fixed; z-index:20000; pointer-events:none; max-width:280px; padding:7px 10px; background:#fff; color:#1f262e; border:1px solid #aab2bc;
      border-radius:6px; font:12px/1.5 Arial,sans-serif; box-shadow:0 3px 10px rgba(0,0,0,.2); white-space:pre-line; overflow-wrap:anywhere; }
    #z16-jump { position:fixed; z-index:20000; transform:translateX(-50%); display:flex; align-items:center; gap:8px; max-width:440px; padding:9px 14px;
      background:#fff; color:#1f262e; border:1px solid #aab2bc; border-radius:6px; font:13px/1.4 Arial,sans-serif; box-shadow:0 3px 10px rgba(0,0,0,.2); }
    /* Above the treemap labels, which show through anything much lower, and below Ext's menus and dialogs. */
    #z16-board { position:fixed; z-index:5000; overflow-y:auto; padding:8px 10px 14px; background:#f4f6f8; color:#1f262e; font:12px/1.3 Arial,sans-serif; text-align:left; }
    #z16-accsw { position:fixed; z-index:5001; }
    .z16-bd-bar { display:flex; flex-wrap:wrap; align-items:center; gap:6px 8px; margin-bottom:8px; }
    .z16-bd button.z16-fchip { max-width:320px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; background:#dbe8f8; color:#0d3b70; }
    .z16-bd-line { margin:8px 2px; color:#3d4752; }
    .z16-cards { display:grid; grid-template-columns:repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap:10px; align-items:start; }
    .z16-card { min-width:0; padding:6px 8px 8px; background:#fff; border:1px solid #d5dae0; border-radius:6px; }
    .z16-time { margin-bottom:10px; }
    .z16-card-head { display:flex; align-items:baseline; justify-content:space-between; gap:8px; padding:2px 4px 5px; }
    .z16-card-head b { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .z16-card-note { flex:0 0 auto; color:#56606c; font-size:11px; }
    .z16-mark { color:#8a3a06; font-weight:bold; }
    .z16-key { display:inline-block; width:9px; height:9px; margin:0 4px 0 10px; border-radius:2px; }
    .z16-wait .z16-row, .z16-wait svg { opacity:.4; }
    .z16-card .z16-row { grid-template-columns:34px minmax(70px,50%) 1fr 58px; }
    .z16-nochip .z16-row { grid-template-columns:minmax(70px,58%) 1fr 58px; }
    .z16-nochip .z16-row > :first-child { display:none; }
    .z16-row[aria-pressed=true] { background:#dbe8f8; font-weight:bold; box-shadow:inset 3px 0 0 #0b65c2; }
    .z16-row small { margin-left:6px; color:#56606c; font-size:11px; font-weight:normal; }
    :is(.z16-ch, .z16-bd) button:disabled { opacity:.45; cursor:default; }
    /* White, because dark mode inverts it. */
    #z16-policy { position:fixed; inset:0; z-index:5002; display:flex; align-items:center; justify-content:center; padding:16px; background:rgba(255,255,255,.65); }
    .z16-pol { width:760px; max-width:100%; max-height:100%; overflow-y:auto; padding:10px 14px; background:#fff; color:#1f262e; border:1px solid #aab2bc; border-radius:8px;
      font:12px/1.4 Arial,sans-serif; text-align:left; box-shadow:0 6px 24px rgba(0,0,0,.25); }
    .z16-pol .z16-card-head b { font-size:14px; }
    .z16-pol-fields { display:grid; grid-template-columns:1fr 1fr; gap:7px 16px; margin:4px; }
    .z16-pol-field { display:grid; grid-template-columns:96px 1fr; align-items:center; gap:8px; }
    .z16-pol-side { display:grid; gap:7px; align-content:start; min-width:0; }
    .z16-pol-label, .z16-pol-picks, .z16-pol-wide { grid-column:1 / -1; }
    .z16-pol-label { margin-bottom:-4px; }
    .z16-pol :is(input[type=text], select, textarea) { width:100%; margin:0; padding:3px 6px; border:1px solid #aab2bc; border-radius:4px; background:#fff; color:#1f262e; font:12px/1.4 Arial,sans-serif; }
    .z16-pol :is(input[type=text], select) { height:25px; }
    .z16-pol input[type=checkbox] { width:14px; height:14px; margin:0; justify-self:start; flex:0 0 auto; }
    .z16-pol textarea { display:block; margin:10px 0 8px; font:11px/1.5 Menlo,Consolas,monospace; white-space:pre; overflow:auto; resize:vertical; }
    .z16-pol-picks { display:grid; grid-template-columns:1fr 1fr; gap:3px 16px; max-height:132px; overflow-y:auto; padding:6px 8px; background:#f4f6f8; border-radius:5px; }
    .z16-pol-side .z16-pol-picks { grid-template-columns:minmax(0,1fr); }
    .z16-pol-picks label { display:flex; align-items:center; gap:6px; min-width:0; }
    .z16-pol-picks label > * { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .z16-pol-picks label:has(input:disabled) { opacity:.45; }
    .z16-pol-picks small { color:#56606c; font-size:11px; }
    .z16-pol-notes { margin:0 4px 10px; color:#3d4752; }
    .z16-pol-notes div { margin-bottom:3px; }
    [data-z16-dim] { opacity:.35 !important; pointer-events:none !important; }
    /* Never display:none here. The treemap measures itself on refresh and comes back blank. */
    .z16-stock-off { visibility:hidden !important; position:absolute !important; pointer-events:none !important; width:var(--z16-w) !important; margin-top:-300px !important; }
    .z16-stock-off * { visibility:hidden !important; pointer-events:none !important; }
  `;
  // One warm ramp, light to dark. The number or word is always there too. [background, text]
  const RISK = { 1: ['#e3e7ec', '#1f262e'], 2: ['#f6dfae', '#1f262e'], 3: ['#f3b568', '#1f262e'], 4: ['#c2410c', '#ffffff'], 5: ['#8f1212', '#ffffff'], '?': ['#ffffff', '#1f262e'] };
  const SEVERITY = { info: RISK[1], low: RISK[2], med: RISK[3], high: RISK[4], crit: RISK[5] };
  const isUnknownApp = (app) => /^unknown-(tcp|udp|p2p)$/i.test(app);
  const riskOf = (r) => (isUnknownApp(r.app) || !r.risk ? '?' : String(r.risk));

  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const mkSvg = (tag, attrs, text) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k]));
    if (text !== undefined) e.textContent = text;
    return e;
  };
  // label is a RISK or SEVERITY key.
  function chip(label) {
    const [bg, fg] = RISK[label] || SEVERITY[label] || RISK['?'];
    const e = mk('span', 'z16-chip', label);
    e.style.backgroundColor = bg; e.style.color = fg;
    if (bg === '#ffffff') e.style.boxShadow = 'inset 0 0 0 1px #56606c';
    return e;
  }
  function scaled(n, units, sep) {
    let i = 0;
    // 999.95 would round up to "1000.0", so step to the next unit a little early.
    while (n >= (i ? 999.95 : 999.5) && i < units.length - 1) { n /= 1000; i++; }
    return (i ? n.toFixed(1).replace(/\.0$/, '') : String(Math.round(n))) + (units[i] ? sep + units[i] : '');
  }
  const fmtBytes = (n) => scaled(n, ['B', 'KB', 'MB', 'GB', 'TB'], ' ');
  const fmtCount = (n) => scaled(n, ['', 'k', 'M', 'G'], '');

  function hideTip() { const t = document.getElementById('z16-tip'); if (t) t.remove(); }
  function showTip(text, x, y) {
    let t = document.getElementById('z16-tip');
    if (!t) { t = mk('div'); t.id = 'z16-tip'; document.body.appendChild(t); }
    if (t.textContent !== text) t.textContent = text;
    const r = t.getBoundingClientRect();
    t.style.left = Math.max(4, x + 14 + r.width > innerWidth ? x - r.width - 10 : x + 14) + 'px';
    t.style.top = Math.max(4, Math.min(y + 14, innerHeight - r.height - 4)) + 'px';
  }
  // Only real input counts, same as the settings panel.
  const onReal = (el, ev, fn) => el.addEventListener(ev, (e) => { if (e.isTrusted) fn(e); });
  function onActivate(el, fn) {
    onReal(el, 'keydown', (e) => {
      if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
      e.preventDefault(); e.stopPropagation();
      fn();
    });
  }
  // Ranked bar row. o: { chip, name, sub, frac, value, tip, key, pressed, onPick }. Leave out frac for no bar,
  // onPick for no click.
  function barRow(o) {
    const row = mk('div', 'z16-row' + (o.onPick || o.frac !== undefined ? '' : ' z16-row-other'));
    row.appendChild(o.chip ? chip(o.chip) : mk('span'));
    const name = mk('span', 'z16-row-name', o.name);
    if (o.sub) name.appendChild(mk('small', '', o.sub));
    row.appendChild(name);
    const bar = mk('span', 'z16-row-bar');
    if (o.frac !== undefined) { const i = mk('i'); i.style.width = `${Math.min(100, o.frac * 100)}%`; bar.appendChild(i); }
    row.appendChild(bar);
    row.appendChild(mk('span', 'z16-row-val', o.value));
    row.addEventListener('mousemove', (e) => showTip(o.tip, e.clientX, e.clientY));
    row.addEventListener('mouseleave', hideTip);
    if (o.onPick) {
      row.dataset.key = o.key || o.name;
      if (o.pressed !== undefined) row.setAttribute('aria-pressed', String(o.pressed));
      row.tabIndex = 0;
      row.setAttribute('role', 'button');
      row.setAttribute('aria-label', o.tip.replace(/\n/g, ', '));
      row.addEventListener('focus', () => { if (row.matches(':focus-visible')) { const r = row.getBoundingClientRect(); showTip(o.tip, r.left + r.width / 2, r.bottom - 10); } });
      row.addEventListener('blur', hideTip);
      onReal(row, 'click', o.onPick);
      onActivate(row, o.onPick);
    }
    return row;
  }

  // ==================================================================
  //  Jump to a log with a query
  // ==================================================================
  // Quotes and parentheses would change what the query means.
  const queryOk = (v) => typeof v === 'string' && !!v.trim() && !/['"()\\\x00-\x1f]/.test(v);
  let jumpTimer = null, lastJump = null;
  function hideJump() { clearTimeout(jumpTimer); const e = document.getElementById('z16-jump'); if (e) e.remove(); }
  function jumpNote(text, o) {
    hideJump();
    const e = mk('div');
    e.id = 'z16-jump';
    e.setAttribute('role', 'status');
    e.appendChild(mk('span', '', text));
    const button = (label, fn) => { const b = mk('button', '', label); b.type = 'button'; onReal(b, 'click', fn); e.appendChild(b); };
    if (o && o.retry) button('Retry', () => { hideJump(); if (lastJump) bridge.send(lastJump); });
    if (o && (o.retry || o.close)) button('Close', hideJump);
    const grid = document.querySelector('[data-z16-dim]');
    const r = grid ? grid.getBoundingClientRect() : { left: 0, width: innerWidth, top: innerHeight / 3 };
    e.style.left = `${r.left + r.width / 2}px`;
    e.style.top = `${r.top + 60}px`;
    document.body.appendChild(e);
    if (o && o.close) jumpTimer = setTimeout(hideJump, 8000);
  }
  // match holds the column values that prove the grid is showing filtered rows.
  // info says what had to be left out of the search, and stays up after the rows arrive.
  let jumpInfo = '';
  function jumpToLog(type, query, match, info) {
    lastJump = { op: 'jump', type, query, match };
    jumpInfo = info || '';
    hideTip();
    bridge.send(lastJump);
  }
  function onJump(m) {
    const say = (t, o) => jumpNote(jumpInfo ? `${t} ${jumpInfo}` : t, o);
    if (m.state === 'opening') say('Opening logs...');
    else if (m.state === 'filtering') say('Filtering...');
    else if (m.state === 'timeout') {
      const saw = Array.isArray(m.saw) ? m.saw.slice(0, 5).map((x) => String(x).slice(0, 60)).join(', ') : '';
      say(saw ? `That log page was not recognized (found ${saw}).` : 'The filtered rows did not show up in time.', { retry: true });
    } else if (m.state === 'done') { if (jumpInfo) jumpNote(jumpInfo, { close: true }); else hideJump(); }
  }

  // ==================================================================
  //  Dashboard charts
  // ==================================================================
  const VIEWS = { bars: 'Bars', map: 'Map', stock: 'Stock' };
  const METRICS = { bytes: 'Bytes', sessions: 'Sessions', threats: 'Threats' };
  const WIDGETS = { top: 'Top Applications', risk: 'Top High Risk Applications' };
  const chartState = { top: { metric: 'bytes', risky: false }, risk: { metric: 'bytes', risky: false } };
  const charts = { on: false, fails: 0, boxes: new Map(), error: '', misses: 0 };

  function cleanRows(rows) {
    const num = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
    return rows.slice(0, 1000).filter((r) => isObj(r) && (typeof r.app === 'string') && r.app.trim()).map((r) => ({
      app: r.app.slice(0, 200), risk: Math.min(5, Math.round(num(r.risk))), bytes: num(r.bytes), sessions: num(r.sessions), threats: num(r.threats)
    }));
  }
  const appTip = (r) => [
    `${r.app}`, riskOf(r) === '?' ? 'Risk: unidentified' : `Risk: ${r.risk}`, `Bytes: ${fmtBytes(r.bytes)}`, `Sessions: ${fmtCount(r.sessions)}`,
    `Bytes per session: ${r.sessions ? fmtBytes(r.bytes / r.sessions) : 'n/a'}`, `Threats: ${fmtCount(r.threats)}`
  ].join('\n');

  function openApp(app) {
    if (!queryOk(app)) return jumpNote('That name has quotes or parentheses in it, so it can\'t be searched safely.', { close: true });
    let q = `( app eq ${app} ) and ( receive_time in last-hour )`;
    const zone = hostCfg().tapZone;
    // The panel flags a zone name we can't use, and it is left out here.
    if (zone && queryOk(zone)) q += ` and ( zone.src neq ${/\s/.test(zone) ? `'${zone}'` : zone} )`;
    jumpToLog('traffic', q, { app });
  }

  function drawBars(body, rows, metric) {
    const fmt = metric === 'bytes' ? fmtBytes : fmtCount;
    const sorted = rows.filter((r) => r[metric] > 0).sort((a, b) => b[metric] - a[metric] || (a.app < b.app ? -1 : 1));
    if (!sorted.length) return body.appendChild(mk('div', 'z16-ch-empty', `No ${METRICS[metric].toLowerCase()} to show in this window.`));
    sorted.slice(0, 10).forEach((r) => body.appendChild(barRow({
      chip: riskOf(r), name: r.app, frac: r[metric] / sorted[0][metric], value: fmt(r[metric]), tip: appTip(r), onPick: () => openApp(r.app)
    })));
    const rest = sorted.slice(10);
    if (!rest.length) return;
    const sum = rest.reduce((n, r) => n + r[metric], 0);
    const name = `Other (${rest.length} app${rest.length === 1 ? '' : 's'})`;
    body.appendChild(barRow({ name, value: fmt(sum), tip: `${name}\n${METRICS[metric]}: ${fmt(sum)}` }));
  }

  function drawMap(body, rows, W, H) {
    const R = 8, L = 52, T = 10, X1 = W - 14, Y1 = H - 32;
    // A log scale has no zero, so anything below 1 sits on 1.
    const lg = (v) => Math.log10(Math.max(1, v));
    const axis = (key, from, to) => {
      const v = rows.map((r) => lg(r[key]));
      let lo = Math.min(...v) - 0.15, hi = Math.max(...v) + 0.15;
      if (Math.floor(hi) - Math.ceil(lo) < 1) { lo = Math.floor(lo + 0.15); hi = Math.max(lo + 1, Math.ceil(hi - 0.15)); }
      const ticks = [];
      for (let t = Math.max(0, Math.ceil(lo)); t <= hi; t++) ticks.push(t);
      return { at: (n) => from + ((n - lo) / (hi - lo)) * (to - from), ticks };
    };
    const x = axis('sessions', L + R, X1 - R), y = axis('bytes', Y1 - R, T + R);
    const svg = mkSvg('svg', { class: 'z16-map', width: W, height: H, role: 'group', 'aria-label': 'Apps by sessions and bytes, log scales' });
    x.ticks.forEach((t) => {
      const px = x.at(t);
      svg.append(mkSvg('line', { class: 'z16-grid', x1: px, x2: px, y1: T, y2: Y1 }), mkSvg('text', { class: 'z16-ax', x: px, y: Y1 + 13, 'text-anchor': 'middle' }, fmtCount(10 ** t)));
    });
    y.ticks.forEach((t) => {
      const py = y.at(t);
      svg.append(mkSvg('line', { class: 'z16-grid', x1: L, x2: X1, y1: py, y2: py }), mkSvg('text', { class: 'z16-ax', x: L - 5, y: py + 3, 'text-anchor': 'end' }, fmtBytes(10 ** t)));
    });
    svg.append(mkSvg('text', { class: 'z16-ax', x: (L + X1) / 2, y: H - 5, 'text-anchor': 'middle' }, 'Sessions'),
      mkSvg('text', { class: 'z16-ax', transform: `translate(9 ${(T + Y1) / 2}) rotate(-90)`, 'text-anchor': 'middle' }, 'Bytes'));

    // Quiet apps pile up in the low corner. Biggest first, nudge each dot to the nearest free spot close by
    // and draw a short line back to where it belongs. If nothing is free it stays put and overlaps.
    const dots = [];
    const free = (px, py) => dots.every((d) => Math.hypot(d.x - px, d.y - py) >= R * 2 + 1);
    rows.slice().sort((a, b) => b.bytes - a.bytes || (a.app < b.app ? -1 : 1)).forEach((r) => {
      const tx = x.at(lg(r.sessions)), ty = y.at(lg(r.bytes));
      let px = tx, py = ty;
      if (!free(px, py)) {
        search: for (let rad = 6; rad <= 90; rad += 6) {
          for (let a = 0; a < 24; a++) {
            const cx = tx + rad * Math.cos(a * Math.PI / 12), cy = ty + rad * Math.sin(a * Math.PI / 12);
            if (cx >= L + R && cx <= X1 - R && cy >= T + R && cy <= Y1 - R && free(cx, cy)) { px = cx; py = cy; break search; }
          }
        }
      }
      dots.push({ r, x: px, y: py, tx, ty });
    });
    dots.forEach((d) => { if (Math.hypot(d.x - d.tx, d.y - d.ty) > 3) svg.appendChild(mkSvg('line', { class: 'z16-lead', x1: d.tx, y1: d.ty, x2: d.x, y2: d.y })); });
    // Smallest first, so the big ones end up on top.
    dots.slice().reverse().forEach((d) => {
      const risk = riskOf(d.r), [bg, fg] = RISK[risk];
      const g = mkSvg('g', { class: 'z16-dot', tabindex: 0, role: 'button', 'aria-label': appTip(d.r).replace(/\n/g, ', ') });
      g.dataset.key = d.r.app;
      const num = mkSvg('text', { x: d.x, y: d.y + 3.5 }, risk);
      num.style.fill = fg;
      g.append(mkSvg('circle', { cx: d.x, cy: d.y, r: R, fill: bg, stroke: risk === '?' || risk === '1' ? '#56606c' : '#ffffff', 'stroke-width': 1 }), num);
      g.addEventListener('focus', () => { if (g.matches(':focus-visible')) { const b = svg.getBoundingClientRect(); showTip(appTip(d.r), b.left + d.x, b.top + d.y); } });
      g.addEventListener('blur', hideTip);
      onActivate(g, () => openApp(d.r.app));
      d.g = g;
      svg.appendChild(g);
    });

    const by = (k, n) => dots.slice().sort((a, b) => b.r[k] - a.r[k]).slice(0, n);
    const taken = dots.map((d) => [d.x - R, d.y - R, d.x + R, d.y + R]);
    new Set([...by('bytes', 8), ...by('sessions', 5)]).forEach((d) => {
      const name = d.r.app.length > 24 ? d.r.app.slice(0, 23) + '…' : d.r.app;
      const w = name.length * 6.2, h = 11;
      const spot = [[d.x + R + 3, d.y - h / 2], [d.x - R - 3 - w, d.y - h / 2], [d.x - w / 2, d.y - R - h - 2], [d.x - w / 2, d.y + R + 2]].find(([lx, ly]) =>
        lx >= L && lx + w <= W && ly >= 0 && ly + h <= Y1 && taken.every((t) => lx + w < t[0] || lx > t[2] || ly + h < t[1] || ly > t[3]));
      if (!spot) return;
      taken.push([spot[0], spot[1], spot[0] + w, spot[1] + h]);
      svg.appendChild(mkSvg('text', { x: spot[0], y: spot[1] + 9 }, name));
    });

    // The hit area is "closest dot within 16px", so crowded dots don't cover each other up.
    let hot = null;
    const nearest = (e) => {
      const b = svg.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top;
      let best = null, dist = 16;
      dots.forEach((d) => { const n = Math.hypot(d.x - mx, d.y - my); if (n <= dist) { dist = n; best = d; } });
      return best;
    };
    const heat = (d) => {
      if (d === hot) return;
      if (hot) hot.g.classList.remove('z16-hot');
      hot = d;
      if (d) d.g.classList.add('z16-hot'); else hideTip();
      svg.classList.toggle('z16-over', !!d);
    };
    svg.addEventListener('mousemove', (e) => { const d = nearest(e); heat(d); if (d) showTip(appTip(d.r), e.clientX, e.clientY); });
    svg.addEventListener('mouseleave', () => heat(null));
    onReal(svg, 'click', (e) => { const d = nearest(e); if (d) openApp(d.r.app); });
    body.appendChild(svg);
  }

  function segment(label, map, current, pick) {
    const s = mk('span', 'z16-seg');
    s.setAttribute('role', 'group');
    s.setAttribute('aria-label', label);
    Object.keys(map).forEach((k) => {
      const b = mk('button', '', map[k]);
      b.type = 'button';
      b.dataset.key = `${label}:${k}`;
      b.setAttribute('aria-pressed', String(k === current));
      onReal(b, 'click', () => pick(k));
      s.appendChild(b);
    });
    return s;
  }

  const viewOf = (kind) => oneOf(cfg.ui.views[kind], Object.keys(VIEWS), 'bars');
  function drawWidget(w) {
    const view = viewOf(w.kind), st = chartState[w.kind];
    // Redrawing drops keyboard focus, so put it back on the same thing afterwards.
    const had = w.box.contains(document.activeElement) ? document.activeElement.dataset.key : '';
    hideTip();
    w.box.textContent = '';
    w.box.classList.toggle('z16-ch-stock', view === 'stock');
    w.host.classList.toggle('z16-stock-off', view !== 'stock');
    w.width = w.box.clientWidth;
    if (w.width) w.host.style.setProperty('--z16-w', `${w.width}px`);

    const redraw = () => guardCharts(() => drawWidget(w));
    const ctl = mk('div', 'z16-ch-ctl');
    if (view === 'bars') ctl.appendChild(segment('Metric', METRICS, st.metric, (k) => { st.metric = k; redraw(); }));
    if (view !== 'stock' && w.kind === 'top') {
      const b = mk('button', 'z16-solo', 'Risk 4+');
      b.type = 'button';
      b.dataset.key = 'risky';
      b.title = 'Only apps with risk 4 or 5, plus unidentified ones';
      b.setAttribute('aria-pressed', String(st.risky));
      onReal(b, 'click', () => { st.risky = !st.risky; redraw(); });
      ctl.appendChild(b);
    }
    const views = segment('View', VIEWS, view, (k) => { cfg.ui.views[w.kind] = k; save(); redraw(); });
    views.classList.add('z16-ch-views');
    ctl.appendChild(views);
    w.box.appendChild(ctl);

    if (view !== 'stock') {
      const body = mk('div', 'z16-ch-body');
      w.box.appendChild(body);
      const risky = w.kind === 'top' && st.risky;
      const rows = risky ? w.rows.filter((r) => r.risk >= 4 || riskOf(r) === '?') : w.rows;
      if (!rows.length) body.appendChild(mk('div', 'z16-ch-empty', risky ? 'No apps at risk 4 or higher in this window.' : 'No apps to show in this window.'));
      else if (view === 'bars') drawBars(body, rows, st.metric);
      else if (w.width > 120) drawMap(body, rows, w.width - 16, 264);
    }
    if (had) { const f = [...w.box.querySelectorAll('[data-key]')].find((e) => e.dataset.key === had); if (f) f.focus(); }
  }

  function dropWidget(id) {
    const w = charts.boxes.get(id);
    if (!w) return;
    w.ro.disconnect();
    w.box.remove();
    w.host.classList.remove('z16-stock-off');
    w.host.style.removeProperty('--z16-w');
    charts.boxes.delete(id);
  }
  function dropAll() { [...charts.boxes.keys()].forEach(dropWidget); hideTip(); }

  // Anything that throws takes our UI down and leaves the stock one. A widget caught halfway through a rebuild
  // recovers on the next pass, but three misses in a row turn the charts off until the setting is flipped.
  function chartsFailed(msg) {
    dropAll();
    if (++charts.fails < 3) return;
    stopCharts();
    charts.error = `Charts stopped, showing the stock ones (${String(msg).slice(0, 120)}).`;
    chartStatus();
  }
  function guardCharts(fn) { try { fn(); return true; } catch (e) { chartsFailed((e && e.message) || e); return false; } }

  function syncWidgets(list) {
    const seen = new Set();
    list.slice(0, 20).forEach((it) => {
      if (!isObj(it) || !WIDGETS[it.kind] || !/^\d+$/.test(it.id)) return;
      const host = document.querySelector(`[data-z16-host="${it.id}"]`);
      if (!host) return;
      seen.add(it.id);
      let w = charts.boxes.get(it.id);
      if (w && (w.host !== host || w.kind !== it.kind)) { dropWidget(it.id); w = null; }
      const raw = JSON.stringify(it.rows);
      const fresh = !w;
      if (!w) {
        const box = mk('div', 'z16-ch');
        box.setAttribute('role', 'group');
        box.setAttribute('aria-label', WIDGETS[it.kind]);
        w = { box, host, kind: it.kind, rows: [], raw: '', width: 0 };
        const mine = w;
        w.ro = new ResizeObserver(() => { if (mine.box.clientWidth && mine.box.clientWidth !== mine.width) guardCharts(() => drawWidget(mine)); });
        charts.boxes.set(it.id, w);
      }
      if (w.box.nextElementSibling !== host) host.before(w.box);
      if (fresh) w.ro.observe(w.box);
      // rows is null while the treemap is being rebuilt. Keep the last picture until it's back.
      const changed = Array.isArray(it.rows) && raw !== w.raw;
      if (changed) { w.raw = raw; w.rows = cleanRows(it.rows); }
      if (fresh || changed || host.classList.contains('z16-stock-off') !== (viewOf(w.kind) !== 'stock')) drawWidget(w);
    });
    [...charts.boxes.keys()].forEach((id) => { if (!seen.has(id)) dropWidget(id); });
  }

  // ==================================================================
  //  ACC charts ("board" in the code and in saved settings)
  // ==================================================================
  const ACC_VIEWS = { board: 'Charts', stock: 'Stock' };
  const ACC_METRICS = { bytes: 'Bytes', sessions: 'Sessions', nthreats: 'Threats', nurlcount: 'URLs', ncontent: 'Content' };
  const ACC_WAIT = 30000; // how long to wait for a card to reload
  const ACC_GONE = 2500;  // a card not seen for this long is being rebuilt. Checks run once a second
  // Names the log's "receive_time in" takes. Anything else, like a custom range, has no equivalent.
  const LOG_RANGES = ['last-15-minutes', 'last-hour', 'last-6-hrs', 'last-12-hrs', 'last-24-hrs', 'last-calendar-day', 'last-7-days', 'last-30-days', 'last-calendar-month'];
  const isUrlKey = (k) => /^(url|category)/i.test(k);
  const isFileKey = (k) => /^file/i.test(k);
  const acc = {
    on: false, fails: 0, misses: 0, error: '', metric: 'bytes', tab: null, range: '', cards: new Map(), filters: [], defs: [], line: null, dns: null,
    load: null, base: new Map(), tids: new Map(), at: 0, rect: null, raw: '', note: ''
  };
  const accView = () => oneOf(cfg.ui.views.acc, Object.keys(ACC_VIEWS), 'board');
  const toNum = (v) => { const n = Number(String(v === undefined ? '' : v).replace(/,/g, '')); return Number.isFinite(n) && n > 0 ? n : 0; };

  function cleanAcc(m) {
    const s = (v, n) => (typeof v === 'string' ? v.slice(0, n || 300) : '');
    const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n).filter((x) => x !== null && x !== undefined) : []);
    return {
      tab: s(m.tab), range: s(m.range, 40), dns: m.dns === true ? true : m.dns === false ? false : null,
      defs: arr(m.defs, 200).map((x) => s(x)),
      filters: arr(m.filters, 100).filter(isObj).map((f) => ({ key: s(f.key), display: s(f.display), value: s(f.value), label: s(f.label), negate: f.negate === true })),
      line: Array.isArray(m.line) ? arr(m.line, 2000).filter(Array.isArray).map((p) => [s(p[0], 20), toNum(p[1]), toNum(p[2])]) : null,
      cards: arr(m.cards, 60).filter(isObj).map((c) => ({
        title: s(c.title), name: s(c.name), gen: s(c.gen), fields: arr(c.fields, 40).map((x) => s(x)),
        rows: arr(c.rows, 12).filter((r) => isObj(r) && isObj(r.cells)).map((r) => {
          const cells = {};
          Object.keys(r.cells).slice(0, 40).forEach((k) => { if (k !== '__proto__') cells[k] = s(r.cells[k]); });
          return { cells, value: s(r.value), host: s(r.host) };
        })
      }))
    };
  }

  const metricOf = (c) => (c.fields.includes(acc.metric) ? acc.metric
    : Object.keys(ACC_METRICS).find((k) => c.fields.includes(k)) || ['count', 'repeatcnt'].find((k) => c.fields.includes(k)) || '');
  const isOthers = (r, c) => /^others?$/i.test(r.cells[c.name] || '');
  const cardTotal = (c) => { const k = metricOf(c); return c.rows.reduce((n, r) => n + toNum(r.cells[k]), 0); };
  const countOf = (v, word) => `${fmtCount(toNum(v))} ${word}${toNum(v) === 1 ? '' : 's'}`;
  const accFmt = (k) => (k === 'bytes' ? fmtBytes : fmtCount);
  function cardRank(c) {
    const f = c.name.toLowerCase();
    if (f === 'threatid' || f === 'tid') return 0;
    if (/^(src|source|from|user)/.test(f)) return 1;
    if (/^app/.test(f)) return 2;
    if (/^(dst|dest|to$)/.test(f)) return 3;
    if (/rule/.test(f)) return 4;
    if (isUrlKey(f)) return 5;
    if (isFileKey(f) || c.fields.includes('ncontent')) return 6;
    return 7;
  }
  // PAN-OS writes severity as a word in some places and a number in others.
  function sevOf(v) {
    const t = String(v || '').toLowerCase();
    return { 1: 'info', 2: 'low', 3: 'med', 4: 'high', 5: 'crit' }[t] || Object.keys(SEVERITY).find((k) => t.startsWith(k)) || '';
  }

  // Filters just changed, by us or in the stock panel. Cards stay dim until their grid has been rebuilt.
  function accLoading() {
    acc.load = { since: Date.now(), gens: new Map([...acc.cards.values()].map((c) => [c.title, c.gen])) };
  }
  function accAct(msg) {
    acc.note = '';
    accLoading();
    acc.load.ours = true;
    bridge.send(Object.assign({ op: 'acc-do' }, msg));
    drawBoard();
  }
  const isActive = (key, value) => acc.filters.find((f) => f.key === key && f.value === value && !f.negate);

  function cardState(c) {
    const now = Date.now(), waited = acc.load ? now - acc.load.since : Infinity;
    const fresh = (x) => now - x.at < ACC_GONE && acc.load && acc.load.gens.get(x.title) !== x.gen;
    let pending = false;
    if (acc.load && waited < ACC_WAIT) {
      pending = !fresh(c);
      // An empty card that is still empty may look untouched, so go by its neighbors.
      if (pending && !c.rows.length && now - c.at < ACC_GONE && waited > 4000 && [...acc.cards.values()].some(fresh)) pending = false;
    } else if (now - c.at >= ACC_GONE) pending = true; // the grid is gone for a moment
    let mark = '';
    if (!pending && acc.filters.length && c.rows.length) {
      const b = acc.base.get(`${acc.tab}|${c.title}`);
      if (cardRank(c) === 6 && acc.filters.some((f) => f.key === 'threatid' || isUrlKey(f.key))) mark = 'Ignores threat and URL filters';
      else if (b && b.metric === metricOf(c) && b.names === c.rows.map((r) => r.value).join('\n') && cardTotal(c) >= b.total * 0.97) mark = 'No change with these filters';
    }
    return { pending, mark };
  }

  // Turns the ACC filters into a log search. Whatever can't be carried over is left out and listed in notes.
  function logQuery() {
    const F = acc.filters, notes = [], clauses = {}, nots = [], match = {};
    const type = F.some((f) => isUrlKey(f.key)) ? 'url' : F.some((f) => isFileKey(f.key)) ? 'data-filtering'
      : /threat|blocked/i.test(acc.tab) || F.some((f) => f.key === 'threatid') ? 'threat' : 'traffic';
    F.forEach((f) => {
      let q = '';
      const quoted = `'${f.value}'`;
      if (f.key === 'threatid') {
        const tid = /^\d+$/.test(f.value) ? f.value : acc.tids.get(f.value);
        if (type === 'threat' && tid) q = `( threatid eq ${tid} )`;
      } else if (!queryOk(f.value)) q = '';
      else if (f.key === 'src' || f.key === 'dst') q = /\s/.test(f.value) ? '' : `( addr.${f.key} in ${f.value} )`;
      else if (f.key === 'app') q = /\s/.test(f.value) ? '' : `( app eq ${f.value} )`;
      else if (f.key === 'rule') q = `( rule eq ${quoted} )`;
      else if (type === 'url' && isUrlKey(f.key)) q = f.key === 'url' ? `( url contains ${quoted} )` : `( category eq ${quoted} )`;
      else if (type === 'data-filtering' && isFileKey(f.key)) q = f.key === 'filename' ? `( filename contains ${quoted} )` : `( filetype eq ${quoted} )`;
      if (!q) { notes.push(`${f.display} ${f.label || f.value}`); return; }
      // Excluding A or B has to mean neither, so excludes are joined with "and".
      if (f.negate) nots.push(`!${q}`); else (clauses[f.key] = clauses[f.key] || []).push(q);
    });
    const parts = Object.values(clauses).map((c) => (c.length > 1 ? `( ${c.join(' or ')} )` : c[0])).concat(nots);
    // One plain filter on a column is enough to tell filtered rows from leftovers.
    ['app', 'src', 'dst'].forEach((k) => { const f = F.filter((x) => x.key === k); if (f.length === 1 && !f[0].negate && clauses[k] && !/\//.test(f[0].value)) match[k] = f[0].value; });
    addRange(parts, notes);
    return { type, query: parts.join(' and '), match, info: notes.length ? `Not in this search: ${notes.join(', ')}.` : '' };
  }
  function addRange(parts, notes) {
    if (LOG_RANGES.includes(acc.range)) parts.push(`( receive_time in ${acc.range} )`);
    else notes.push(acc.range ? `the time range (${acc.range} has no log equivalent)` : 'the time range (could not read it)');
  }

  function drawTimeline(pts, W) {
    const H = 120, L = 60, T = 8, B = H - 18, X1 = W - 10;
    const up = Math.max(...pts.map((p) => p[1])), down = Math.max(...pts.map((p) => p[2]));
    const mid = T + (B - T) * Math.min(0.8, Math.max(0.2, up / ((up + down) || 1)));
    const x = (i) => L + (i / Math.max(1, pts.length - 1)) * (X1 - L);
    const k = Math.min((mid - T) / (up || 1), (B - mid) / (down || 1)); // one scale for both directions
    const svg = mkSvg('svg', { class: 'z16-map', width: W, height: H, role: 'img', 'aria-label': `Bytes over time. Received up to ${fmtBytes(up)}, sent up to ${fmtBytes(down)} per interval.` });
    const area = (n, dir, fill) => svg.appendChild(mkSvg('path', { fill, d: `M${x(0)} ${mid}` + pts.map((p, i) => `L${x(i).toFixed(1)} ${(mid - dir * p[n] * k).toFixed(1)}`).join('') + `L${x(pts.length - 1)} ${mid}Z` }));
    area(1, 1, '#2a78d6');
    area(2, -1, '#c2410c');
    svg.appendChild(mkSvg('line', { x1: L, x2: X1, y1: mid, y2: mid, stroke: '#ffffff', 'stroke-width': 2 }));
    svg.append(mkSvg('text', { class: 'z16-ax', x: L - 6, y: mid - up * k + 8, 'text-anchor': 'end' }, fmtBytes(up)),
      mkSvg('text', { class: 'z16-ax', x: L - 6, y: mid + 3, 'text-anchor': 'end' }, '0'));
    if (down * k > 14) svg.appendChild(mkSvg('text', { class: 'z16-ax', x: L - 6, y: mid + down * k, 'text-anchor': 'end' }, fmtBytes(down)));
    const step = Math.max(1, Math.ceil(pts.length / Math.max(2, Math.floor((X1 - L) / 90))));
    for (let i = 0; i < pts.length; i += step) {
      const px = x(i);
      svg.appendChild(mkSvg('text', { class: 'z16-ax', x: px, y: H - 4, 'text-anchor': i ? (px > X1 - 30 ? 'end' : 'middle') : 'start' }, pts[i][0]));
    }
    const cross = mkSvg('line', { y1: T, y2: B, stroke: '#56606c', 'stroke-width': 1, visibility: 'hidden' });
    svg.appendChild(cross);
    svg.addEventListener('mousemove', (e) => {
      const i = Math.min(pts.length - 1, Math.max(0, Math.round((e.clientX - svg.getBoundingClientRect().left - L) / (X1 - L) * (pts.length - 1))));
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
      showTip(`${pts[i][0]}\nReceived: ${fmtBytes(pts[i][1])}\nSent: ${fmtBytes(pts[i][2])}`, e.clientX, e.clientY);
    });
    svg.addEventListener('mouseleave', () => { cross.setAttribute('visibility', 'hidden'); hideTip(); });
    return svg;
  }

  function drawCard(c, st) {
    const key = metricOf(c), fmt = accFmt(key);
    const el = mk('div', 'z16-card' + (st.pending ? ' z16-wait' : ''));
    const head = mk('div', 'z16-card-head');
    head.append(mk('b', '', c.title), mk('span', 'z16-card-note', st.pending ? 'loading...' : st.mark || (ACC_METRICS[key] || 'Count').toLowerCase()));
    if (st.mark && !st.pending) head.lastChild.classList.add('z16-mark');
    el.appendChild(head);
    const rows = c.rows.slice().sort((a, b) => isOthers(a, c) - isOthers(b, c) || toNum(b.cells[key]) - toNum(a.cells[key]));
    const max = Math.max(1, ...rows.filter((r) => !isOthers(r, c)).map((r) => toNum(r.cells[key])));
    const canFilter = acc.defs.includes(c.name);
    const chips = rows.map((r) => (c.fields.includes('severity') ? sevOf(r.cells.severity)
      : /^app/.test(c.name) && c.fields.includes('risk-of-app') ? riskOf({ app: r.cells[c.name], risk: toNum(r.cells['risk-of-app']) }) : ''));
    if (!chips.some(Boolean)) el.classList.add('z16-nochip');
    rows.forEach((r, i) => {
      const own = r.cells[c.name], others = isOthers(r, c);
      const host = !others && /^(src|dst)$/.test(c.name) && r.host && r.host !== own ? r.host : '';
      const name = host || own || '(none)';
      const extra = [];
      if (c.name === 'filename' && r.cells['file-type']) extra.push(r.cells['file-type']);
      if (r.cells['nunique-of-apps']) extra.push(countOf(r.cells['nunique-of-apps'], 'app'));
      if (r.cells['nunique-of-users']) extra.push(countOf(r.cells['nunique-of-users'], 'user'));
      const tip = [name];
      if (host) tip.push(`Address: ${own}`);
      if (chips[i] && !others) tip.push(c.fields.includes('severity') ? `Severity: ${r.cells.severity}` : `Risk: ${chips[i] === '?' ? 'unidentified' : chips[i]}`);
      tip.push(...extra);
      Object.keys(ACC_METRICS).concat('count', 'repeatcnt').forEach((k) => { if (c.fields.includes(k) && r.cells[k]) tip.push(`${ACC_METRICS[k] || 'Count'}: ${accFmt(k)(toNum(r.cells[k]))}`); });
      const on = isActive(c.name, r.value);
      el.appendChild(barRow({
        key: `${c.title}:${r.value}`, name, sub: extra.join(', '), chip: others ? '' : chips[i], value: fmt(toNum(r.cells[key])), tip: tip.join('\n'),
        frac: others ? undefined : toNum(r.cells[key]) / max, pressed: !!on,
        onPick: canFilter && !others && r.value ? () => accAct({ act: on ? 'remove' : 'add', key: c.name, value: r.value, negate: false }) : null
      }));
    });
    return el;
  }

  function openLogs() {
    const q = logQuery();
    jumpToLog(q.type, q.query, q.match, q.info);
  }
  function openDnsLog() {
    const parts = [], notes = [];
    addRange(parts, notes);
    jumpToLog('dns-security', parts.join(' and '), {}, notes.length ? `Not in this search: ${notes.join(', ')}.` : '');
  }

  // ==================================================================
  //  ACC policy builder
  // ==================================================================
  // Turns what the ACC shows into "set" commands for a single-vsys firewall. Text only: nothing here talks to the
  // firewall. The values come from traffic and end up in an admin's CLI, so each one has to match a list of allowed
  // characters. No quotes, question marks (the CLI's help key) or line breaks get through anywhere.
  const POLICY_NAME = /^[A-Za-z0-9][\w .-]{0,62}$/;
  function isAddress(v) {
    const v4 = (t) => /^\d{1,3}(\.\d{1,3}){3}$/.test(t) && t.split('.').every((n) => Number(n) <= 255);
    const v6 = (t) => { if (!/^[0-9a-f:.]+$/i.test(t) || !t.includes(':')) return false; try { return !!new URL(`http://[${t}]/`); } catch (e) { return false; } };
    const range = v.split('-');
    if (range.length === 2) return range.every(v4) || range.every(v6);
    const m = v.match(/^([^/]+)(?:\/(\d{1,3}))?$/);
    return !!m && ((v4(m[1]) && Number(m[2] || 0) <= 32) || (v6(m[1]) && Number(m[2] || 0) <= 128));
  }
  // Private ranges show up as regions too, written like 10.0.0.0-10.255.255.255. A rule takes those as addresses.
  const isRegion = (v) => /^[A-Z]{2}$/.test(v) || isAddress(v);
  // These are the log's words for traffic it couldn't identify, or that never got that far.
  const isRuleApp = (v) => POLICY_NAME.test(v) && !/^(any|incomplete|insufficient-data|not-applicable|unknown-.*)$/i.test(v);
  // A backslash at the end would escape the closing quote.
  const isUser = (v) => /^[\p{L}\p{N}_][\p{L}\p{N}_ .@\\$&+=,/-]*$/u.test(v) && !/\\$/.test(v) && !/^any$/i.test(v);
  const POLICY_OK = { src: isAddress, dst: isAddress, srcRegion: isRegion, dstRegion: isRegion, user: isUser, app: isRuleApp };

  // Go by the field name, then by the English title.
  function policyKind(name, title) {
    const n = String(name).toLowerCase().replace(/[^a-z0-9]/g, ''), t = String(title || '');
    const side = /^(src|source)/.test(n) ? 'src' : /^(dst|dest|destination)/.test(n) ? 'dst' : '';
    if (side && /(loc|location|region|country|cc)$/.test(n)) return side + 'Region';
    if (/^(src|source)?user(name)?$/.test(n)) return 'user';
    if (/^(src|source|dst|dest|destination)(ip|addr|address)?$/.test(n)) return side;
    if (/^app(lication)?(name)?$/.test(n)) return 'app';
    if (/^rule(name)?$/.test(n)) return 'rule';
    const m = t.match(/^(source|destination) (ip|address|region|country)/i);
    if (m) return (/^s/i.test(m[1]) ? 'src' : 'dst') + (/^(region|country)/i.test(m[2]) ? 'Region' : '');
    return /^(source )?user( activity)?$/i.test(t) ? 'user' : /^application( usage)?$/i.test(t) ? 'app' : /^rule( usage)?$/i.test(t) ? 'rule' : '';
  }

  // A copy of what the ACC shows right now, so a refresh behind the dialog can't change the rule.
  function policySeed() {
    const seed = { tab: acc.tab || '', range: acc.range, filters: acc.filters.map((f) => Object.assign({ kind: policyKind(f.key, f.display) }, f)), rows: { rule: [] }, cards: [] };
    Object.keys(POLICY_OK).forEach((k) => { seed.rows[k] = []; });
    const add = (kind, value, note) => { if (value && !seed.rows[kind].some((r) => r.value === value)) seed.rows[kind].push({ value, note: note || '' }); };
    seed.filters.forEach((f) => { if (f.kind === 'app' && !f.negate) add('app', f.value, 'ACC filter'); });
    [...acc.cards.values()].forEach((c) => {
      seed.cards.push({ title: c.title, name: c.name, fields: c.fields, rows: c.rows });
      const kind = policyKind(c.name, c.title), key = metricOf(c);
      if (!kind) return;
      c.rows.filter((r) => !isOthers(r, c)).forEach((r) => {
        const name = r.cells[c.name] || '', label = r.host && r.host !== r.value ? r.host : name !== r.value ? name : '';
        add(kind, r.value, [label, key && accFmt(key)(toNum(r.cells[key]))].filter(Boolean).join(', '));
      });
    });
    return seed;
  }

  // f: { name, from, to, srcMode, dstMode, anyApp, picks, service, action, profile, place, disabled, seed, date }
  // A mode is 'any' or the kind to use. picks holds the ticked values for each kind. While there are errors there
  // is no text, so half a rule can't be copied.
  function policyCommands(f) {
    const errors = [], warnings = [], show = (v) => JSON.stringify(String(v).slice(0, 80));
    const q = (v) => `"${v}"`, bare = (v) => (/^[\w.:/-]+$/.test(v) ? v : q(v));
    const list = (v) => (v.length > 1 ? `[ ${v.join(' ')} ]` : v[0]);
    const name = f.name.trim(), profile = f.profile.trim();
    if (!POLICY_NAME.test(name)) errors.push('The rule name needs 1 to 63 letters, numbers, spaces, dots, dashes or underscores, starting with a letter or number.');
    const zones = (v, label) => {
      const z = [...new Set(v.split(',').map((x) => x.trim()).filter(Boolean))];
      if (!z.length) errors.push(`Enter the ${label} zone, or any.`);
      z.filter((x) => !POLICY_NAME.test(x)).forEach((x) => errors.push(`${show(x)} is not a zone name sonap can use.`));
      if (z.some((x) => /^any$/i.test(x))) { if (z.length > 1) errors.push(`The ${label} zone is any or a list of names, not both.`); return 'any'; }
      return list(z.map(q));
    };
    const members = (kind) => {
      const all = f.picks[kind] || [], good = all.filter(POLICY_OK[kind]), bad = all.filter((v) => !POLICY_OK[kind](v));
      if (bad.length) warnings.push(`Left out, because a rule can't use them or they have unsafe characters: ${bad.map(show).join(', ')}.`);
      return good;
    };
    const side = (mode, label) => {
      if (mode === 'any') return 'any';
      const m = members(mode);
      // Never fall back to any here. That would open the rule up.
      if (!m.length) { errors.push(`Tick at least one usable ${label}, or set it to any.`); return ''; }
      return list(m.map(bare));
    };
    const from = zones(f.from, 'from'), to = zones(f.to, 'to');
    const source = side(f.srcMode, 'source'), dest = side(f.dstMode, 'destination');
    const users = members('user'), apps = f.anyApp ? ['any'] : members('app');
    if ((f.picks.user || []).length && !users.length) errors.push('None of the ticked users can be used. Untick them to match any user.');
    if (!apps.length) errors.push('Tick at least one usable application, or Any.');
    if (profile && !POLICY_NAME.test(profile)) errors.push('That profile group name has characters sonap can\'t use.');
    if (f.place && f.place !== 'top' && !POLICY_NAME.test(f.place.before)) errors.push('The rule to place this before has a name sonap can\'t use.');
    if (f.place && f.place !== 'top' && f.place.before === name) errors.push('The new rule has the same name as the rule it goes before.');

    const wide = [], lost = [];
    f.seed.filters.forEach((x) => {
      const label = `${x.negate ? 'not ' : ''}${x.display} ${x.label || x.value}`;
      if (x.negate || !['src', 'srcRegion', 'dst', 'dstRegion', 'user', 'app'].includes(x.kind)) lost.push(label);
      else if ((/^src/.test(x.kind) && f.srcMode === 'any') || (/^dst/.test(x.kind) && f.dstMode === 'any') || (x.kind === 'user' && !users.length) || (x.kind === 'app' && f.anyApp)) wide.push(label);
    });
    if (lost.length) warnings.push(`ACC filters that are not in the rule: ${lost.join(', ')}.`);
    if (wide.length) warnings.push(`The rule is wider than the ACC filter, because that field is set to any: ${wide.join(', ')}.`);
    if (errors.length) return { text: '', errors, warnings };

    const rule = `rulebase security rules ${q(name)}`;
    const range = String(f.seed.range || '').replace(/[^a-z0-9-]/gi, '') || 'unknown time range';
    const lines = [`disabled ${f.disabled ? 'yes' : 'no'}`, `from ${from}`, `to ${to}`, `source ${source}`, `source-user ${users.length ? list(users.map(q)) : 'any'}`,
      `destination ${dest}`, `application ${list(apps.map(bare))}`, `service ${f.service === 'any' ? 'any' : 'application-default'}`, 'category any',
      `action ${f.action === 'deny' ? 'deny' : 'allow'}`, 'log-end yes'];
    if (profile) lines.push(`profile-setting group ${q(profile)}`);
    lines.push(`description ${q(`From ACC, ${range}, ${f.date}`)}`);
    const out = lines.map((l) => `set ${rule} ${l}`);
    if (f.place) out.push(`move ${rule} ${f.place === 'top' ? 'top' : `before ${q(f.place.before)}`}`);
    return { text: out.join('\n') + '\n', errors, warnings };
  }

  function policyCsv(seed) {
    // A spreadsheet runs cells that start with these as formulas.
    const cell = (v) => { const t = String(v === undefined ? '' : v); return `"${(/^[=+\-@\t\r]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`; };
    const nums = ['bytes', 'sessions', 'nthreats', 'nurlcount', 'ncontent', 'count', 'repeatcnt'].filter((k) => seed.cards.some((c) => c.fields.includes(k)));
    const rows = [['card', 'value', 'name', ...nums], ['ACC tab', seed.tab], ['Time range', seed.range]];
    seed.filters.forEach((f) => rows.push([f.negate ? 'Filter (exclude)' : 'Filter', f.value, f.display]));
    seed.cards.forEach((c) => c.rows.forEach((r) => rows.push([c.title, r.value, r.host || r.cells[c.name], ...nums.map((k) => r.cells[k])])));
    return '\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
  }

  function saveFile(name, type, text) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = mk('a');
    a.href = url; a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  let policyKeys = null;
  function closePolicy() {
    const e = document.getElementById('z16-policy');
    if (policyKeys) { document.removeEventListener('keydown', policyKeys, true); policyKeys = null; }
    if (!e) return;
    e.remove();
    const b = document.querySelector('#z16-board [data-key=policy]'); // the board may have been redrawn since
    if (b) b.focus({ preventScroll: true });
  }
  function openPolicy() {
    closePolicy();
    hideTip();
    const seed = policySeed(), now = new Date(), two = (n) => String(n).padStart(2, '0');
    const day = [now.getFullYear(), two(now.getMonth() + 1), two(now.getDate())];
    const apps = seed.filters.filter((f) => f.kind === 'app' && !f.negate).map((f) => f.value);
    const slug = (apps[0] || 'policy').replace(/[^\w.-]+/g, '-').slice(0, 50);
    const form = {
      name: `acc-${slug}-${day.join('')}`, from: '', to: '', srcMode: 'src', dstMode: 'any', anyApp: false, service: 'application-default', action: 'allow',
      profile: '', place: '', disabled: true, seed, date: day.join('-'), picks: { src: seed.rows.src.map((r) => r.value), app: apps }
    };
    let result = null;

    const wrap = mk('div', 'z16-bd'), box = mk('div', 'z16-pol');
    wrap.id = 'z16-policy';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Build policy');
    const fields = mk('div', 'z16-pol-fields'), preview = mk('textarea'), notes = mk('div', 'z16-pol-notes'), status = mk('span', 'z16-card-note');
    preview.readOnly = true;
    preview.rows = 9;
    preview.wrap = 'off';
    preview.setAttribute('aria-label', 'Commands');
    notes.setAttribute('role', 'status');
    status.setAttribute('role', 'status');

    const update = () => {
      result = policyCommands(form);
      preview.value = result.text;
      preview.placeholder = result.errors.length ? 'The commands show up here once the form is complete.' : '';
      notes.textContent = '';
      result.errors.forEach((t) => notes.appendChild(mk('div', 'z16-mark', t)));
      result.warnings.forEach((t) => notes.appendChild(mk('div', '', t)));
      copy.disabled = txt.disabled = !result.text;
      status.textContent = '';
    };
    let into = fields; // where the next field goes
    const field = (label, el) => { const l = mk('label', 'z16-pol-field'); l.append(mk('span', '', label), el); into.appendChild(l); return el; };
    const input = (label, key, hint) => {
      const i = field(label, mk('input'));
      i.type = 'text'; i.value = form[key]; i.placeholder = hint || ''; i.autocomplete = 'off'; i.spellcheck = false;
      onReal(i, 'input', () => { form[key] = i.value; update(); });
      return i;
    };
    const select = (label, options, value, fn) => {
      const s = field(label, mk('select'));
      options.forEach(([v, t]) => { const o = mk('option', '', t); o.value = v; s.appendChild(o); });
      s.value = value;
      onReal(s, 'change', () => { fn(s.value); update(); });
    };
    const picks = (label) => {
      const el = mk('div', 'z16-pol-picks');
      el.setAttribute('role', 'group');
      el.setAttribute('aria-label', label);
      into.appendChild(el);
      return (kind) => {
        el.textContent = '';
        el.style.display = kind === 'any' ? 'none' : '';
        if (kind === 'any') return;
        const rows = seed.rows[kind], on = form.picks[kind] = form.picks[kind] || [];
        const boxes = [];
        if (kind === 'app') {
          // The other ticks are only greyed out, so they are still there when Any comes off again.
          const l = mk('label'), c = mk('input');
          c.type = 'checkbox'; c.checked = form.anyApp;
          onReal(c, 'change', () => { form.anyApp = c.checked; boxes.forEach((b) => { b.disabled = c.checked; }); update(); });
          l.append(c, mk('span', '', 'Any'), mk('small', '', 'every application'));
          el.appendChild(l);
        }
        if (!rows.length) el.appendChild(mk('span', 'z16-card-note', 'The ACC shows none on this tab.'));
        rows.forEach((r) => {
          const l = mk('label'), c = mk('input');
          c.type = 'checkbox'; c.checked = on.includes(r.value); c.disabled = kind === 'app' && form.anyApp;
          boxes.push(c);
          onReal(c, 'change', () => {
            const i = on.indexOf(r.value);
            if (c.checked && i < 0) on.push(r.value); else if (!c.checked && i >= 0) on.splice(i, 1);
            update();
          });
          l.append(c, mk('span', '', r.value));
          if (r.note) l.appendChild(mk('small', '', r.note));
          el.appendChild(l);
        });
      };
    };
    const ends = (label, key, kind) => {
      let draw = null;
      select(label, [['any', 'Any'], [kind, 'Addresses seen'], [kind + 'Region', 'Regions seen']], form[key], (v) => { form[key] = v; draw(v); });
      draw = picks(label);
      draw(form[key]);
    };

    const name = input('Rule name', 'name');
    name.maxLength = 63;
    name.parentElement.classList.add('z16-pol-wide');
    // Where it comes from on the left, where it goes on the right.
    into = fields.appendChild(mk('div', 'z16-pol-side'));
    const first = input('From zone', 'from', 'trust, or any');
    ends('Source', 'srcMode', 'src');
    into = fields.appendChild(mk('div', 'z16-pol-side'));
    input('To zone', 'to', 'untrust, or any');
    ends('Destination', 'dstMode', 'dst');
    into = fields;
    fields.appendChild(mk('div', 'z16-pol-label', 'Applications'));
    picks('Applications')('app');
    fields.appendChild(mk('div', 'z16-pol-label', 'Users (none ticked means any)'));
    picks('Users')('user');
    select('Service', [['application-default', 'application-default'], ['any', 'any']], form.service, (v) => { form.service = v; });
    select('Action', [['allow', 'Allow'], ['deny', 'Deny']], form.action, (v) => { form.action = v; });
    input('Profile group', 'profile', 'optional');
    // Nothing can go before the two built-in defaults.
    const rules = seed.rows.rule.map((r) => r.value).filter((v) => POLICY_NAME.test(v) && !/^(intra|inter)zone-default$/i.test(v));
    select('Position', [['', 'Bottom'], ['top', 'Top'], ...rules.map((v, i) => [`r${i}`, `Before ${v}`])], '', (v) => { form.place = /^r\d/.test(v) ? { before: rules[Number(v.slice(1))] } : v; });
    const off = field('Create disabled', mk('input'));
    off.type = 'checkbox'; off.checked = true;
    onReal(off, 'change', () => { form.disabled = off.checked; update(); });

    const button = (label, fn) => { const b = mk('button', 'z16-solo', label); b.type = 'button'; onReal(b, 'click', fn); return b; };
    const copy = button('Copy', async () => {
      try { await navigator.clipboard.writeText(result.text); status.textContent = 'Copied. Paste it in configure mode.'; }
      catch (e) { preview.focus(); preview.select(); status.textContent = 'The browser blocked clipboard access. Copy the selected text.'; }
    });
    const file = () => (POLICY_NAME.test(form.name.trim()) ? form.name.trim().replace(/[ .]+/g, '-') : 'acc-policy');
    const txt = button('Download .txt', () => saveFile(`${file()}.txt`, 'text/plain', result.text));
    const csv = button('Download data (.csv)', () => saveFile(`${file()}-data.csv`, 'text/csv', policyCsv(seed)));
    const bar = mk('div', 'z16-bd-bar'), head = mk('div', 'z16-card-head');
    bar.append(copy, txt, csv, button('Close', closePolicy), status);
    head.append(mk('b', '', 'Build policy'), mk('span', 'z16-card-note', [seed.tab, seed.range].filter(Boolean).join(', ')));
    box.append(head, fields, preview, notes, bar);
    wrap.appendChild(box);
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'keydown', 'keyup', 'keypress', 'wheel']
      .forEach((ev) => wrap.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }));
    // On the document, so Esc and Tab still work if the page takes the focus away.
    policyKeys = (e) => {
      if (!e.isTrusted) return;
      const panel = document.getElementById('z16-dm-panel');
      if (panel && panel.contains(e.target)) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePolicy(); return; }
      if (e.key !== 'Tab') return;
      const all = [...box.querySelectorAll('input, select, textarea, button')].filter((x) => !x.disabled && x.offsetParent);
      const i = all.indexOf(document.activeElement), to = e.shiftKey ? (i === 0 || i < 0 ? all.length - 1 : -1) : (i === all.length - 1 || i < 0 ? 0 : -1);
      if (to >= 0) { e.preventDefault(); all[to].focus(); }
    };
    document.addEventListener('keydown', policyKeys, true);
    document.body.appendChild(wrap);
    update();
    first.focus();
  }

  // Where the board may go: the card area, cut to what its scroll boxes show, and never over the footer.
  function boardRect() {
    const area = document.querySelector('[data-z16-acc]');
    if (!area) return null;
    const a = area.getBoundingClientRect();
    const r = { l: Math.max(0, a.left), t: Math.max(0, a.top), r: Math.min(innerWidth, a.right), b: Math.min(innerHeight, a.bottom) };
    for (let p = area.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflow === 'visible') continue;
      const q = p.getBoundingClientRect();
      r.l = Math.max(r.l, q.left); r.t = Math.max(r.t, q.top); r.r = Math.min(r.r, q.right); r.b = Math.min(r.b, q.bottom);
    }
    const foot = document.getElementById('footerPanel'), f = foot && foot.getBoundingClientRect();
    if (f && f.height && f.top > r.t) r.b = Math.min(r.b, f.top);
    return r.r - r.l > 200 && r.b - r.t > 120 ? r : null;
  }
  function placeBoard() {
    const sw = document.getElementById('z16-accsw'), b = document.getElementById('z16-board');
    const r = boardRect() || acc.rect;
    if (!r) return;
    acc.rect = r;
    if (b) Object.assign(b.style, { left: `${r.l}px`, top: `${r.t}px`, width: `${r.r - r.l}px`, height: `${r.b - r.t}px` });
    if (!sw) return;
    // Right after the last tab, which keeps it away from the risk gauge on the far side.
    const strip = document.querySelector('[data-z16-tabs]');
    const tabs = strip ? [...strip.querySelectorAll('li')].map((li) => li.getBoundingClientRect()).filter((q) => q.width > 8 && q.height > 8) : [];
    const last = tabs.sort((x, y) => y.right - x.right)[0];
    const w = sw.offsetWidth, h = sw.offsetHeight;
    sw.style.left = `${Math.max(4, Math.min(last ? last.right + 12 : r.l, innerWidth - w - 8))}px`;
    sw.style.top = `${Math.max(0, last ? last.top + (last.height - h) / 2 : r.t - h - 4)}px`;
  }
  function dropBoard() {
    ['z16-board', 'z16-accsw'].forEach((id) => { const e = document.getElementById(id); if (e) { e.remove(); hideTip(); } });
    acc.raw = '';
  }

  function drawBoard() {
    const view = accView();
    let sw = document.getElementById('z16-accsw'), b = document.getElementById('z16-board');
    if (!sw || sw.dataset.view !== view) {
      const had = sw && sw.contains(document.activeElement);
      if (sw) sw.remove();
      sw = mk('div', 'z16-bd');
      sw.id = 'z16-accsw';
      sw.dataset.view = view;
      sw.appendChild(segment('ACC view', ACC_VIEWS, view, (k) => { cfg.ui.views.acc = k; save(); guardAcc(drawBoard); }));
      document.body.appendChild(sw);
      if (had) sw.querySelector('[aria-pressed=true]').focus();
    }
    if (view === 'stock') { if (b) { b.remove(); hideTip(); } acc.raw = ''; return placeBoard(); }
    if (!b) {
      b = mk('div', 'z16-bd');
      b.id = 'z16-board';
      b.setAttribute('role', 'region');
      b.setAttribute('aria-label', 'ACC charts');
      document.body.appendChild(b);
      acc.raw = '';
    }
    placeBoard();

    const cards = [...acc.cards.values()].map((c) => ({ c, st: cardState(c) }));
    cards.sort((x, y) => cardRank(x.c) - cardRank(y.c)); // sort is stable, so ties keep the page's order
    const hasData = (x) => x.st.pending || cardTotal(x.c) > 0;
    const full = cards.filter(hasData), empty = cards.filter((x) => !hasData(x));
    const metrics = Object.keys(ACC_METRICS).filter((k) => cards.some((x) => x.c.fields.includes(k)));
    const dnsHits = acc.dns !== false && cards.some((x) => x.c.rows.some((r) => r.cells.app === 'dns-base' && toNum(r.cells.nthreats) > 0));
    const waiting = cards.some((x) => x.st.pending);
    // Redraw only when something you can see has changed.
    const raw = JSON.stringify([b.clientWidth, acc.metric, acc.filters, acc.defs, acc.line, acc.range, acc.note, dnsHits, cards], (k, v) => (k === 'at' || k === 'gen' ? undefined : v));
    if (raw === acc.raw) return;
    acc.raw = raw;

    const had = b.contains(document.activeElement) ? document.activeElement.dataset.key : '', top = b.scrollTop;
    hideTip();
    b.textContent = '';
    const bar = mk('div', 'z16-bd-bar');
    acc.filters.forEach((f) => {
      const x = mk('button', 'z16-solo z16-fchip', `${f.negate ? 'not ' : ''}${f.display}: ${f.label || f.value} ✕`);
      x.type = 'button';
      x.dataset.key = `f:${f.negate}:${f.key}:${f.value}`;
      x.setAttribute('aria-label', `Remove filter ${f.negate ? 'not ' : ''}${f.display} ${f.label || f.value}`);
      onReal(x, 'click', () => accAct({ act: 'remove', key: f.key, value: f.value, negate: f.negate }));
      bar.appendChild(x);
    });
    if (acc.filters.length) {
      const x = mk('button', 'z16-solo', 'Clear all');
      x.type = 'button';
      x.dataset.key = 'clear';
      onReal(x, 'click', () => accAct({ act: 'clear' }));
      bar.appendChild(x);
    } else bar.appendChild(mk('span', 'z16-card-note', 'Click a row to filter.'));
    if (metrics.length > 1) {
      const cur = metrics.includes(acc.metric) ? acc.metric : '';
      const pick = segment('Metric', Object.fromEntries(metrics.map((k) => [k, ACC_METRICS[k]])), cur, (k) => { acc.metric = k; guardAcc(drawBoard); });
      pick.title = 'Sorts the rows PAN-OS loaded. It picks each card\'s top 10 by the metric set in the stock view.';
      pick.classList.add('z16-ch-views');
      bar.appendChild(pick);
    }
    const logs = mk('button', 'z16-solo' + (metrics.length > 1 ? '' : ' z16-ch-views'), 'View logs');
    logs.type = 'button';
    logs.dataset.key = 'logs';
    onReal(logs, 'click', openLogs);
    bar.appendChild(logs);
    const policy = mk('button', 'z16-solo', 'Build policy');
    policy.type = 'button';
    policy.dataset.key = 'policy';
    policy.disabled = waiting || !cards.length;
    policy.title = 'Turns what is shown here into set commands to copy. Changes nothing on the firewall.';
    onReal(policy, 'click', () => guardAcc(openPolicy));
    bar.appendChild(policy);
    b.appendChild(bar);
    if (acc.note) { const n = mk('div', 'z16-bd-line z16-mark', acc.note); n.setAttribute('role', 'status'); b.appendChild(n); }
    if (dnsHits) {
      const n = mk('div', 'z16-bd-line', acc.dns ? 'dns-base has threats. Those can be missing from Threat Activity. ' : 'dns-base has threats. If this version has a DNS Security log, look there too. ');
      const x = mk('button', 'z16-solo', 'Open DNS Security log');
      x.type = 'button';
      x.dataset.key = 'dns';
      onReal(x, 'click', openDnsLog);
      n.appendChild(x);
      b.appendChild(n);
    }
    if (acc.line && acc.line.length > 1) {
      const t = mk('div', 'z16-card z16-time' + (waiting ? ' z16-wait' : ''));
      const h = mk('div', 'z16-card-head'), key = mk('span', 'z16-card-note');
      [['#2a78d6', 'received (above)'], ['#c2410c', 'sent (below)']].forEach(([color, label]) => { const i = mk('i', 'z16-key'); i.style.backgroundColor = color; key.append(i, label); });
      h.append(mk('b', '', 'Bytes over time'), key);
      t.appendChild(h);
      b.appendChild(t);
      t.appendChild(drawTimeline(acc.line, Math.max(200, t.clientWidth - 18)));
    }
    const grid = mk('div', 'z16-cards');
    full.forEach((x) => grid.appendChild(drawCard(x.c, x.st)));
    b.appendChild(grid);
    if (!cards.length) b.appendChild(mk('div', 'z16-bd-line', 'loading...'));
    if (empty.length) b.appendChild(mk('div', 'z16-bd-line', `Nothing in this window for ${empty.map((x) => x.c.title).join(', ')}.`));
    b.scrollTop = top;
    if (had) { const f = [...b.querySelectorAll('[data-key]')].find((e) => e.dataset.key === had); if (f) f.focus({ preventScroll: true }); }
  }

  function syncAcc(m) {
    const was = acc.misses >= 20;
    if (!m.on) { dropBoard(); acc.tab = null; acc.rect = null; acc.misses = 0; if (was) chartStatus(); return; }
    const now = Date.now(), d = cleanAcc(m);
    if (d.tab !== acc.tab) { Object.assign(acc, { tab: d.tab, cards: new Map(), load: null, rect: null, at: 0, line: null, note: '' }); dropBoard(); }
    // Grids disappear while they load, so hold the board for a while before giving up on the tab.
    if (!m.missing && m.area) { acc.at = now; acc.misses = 0; }
    else if (now - acc.at > ACC_WAIT) { dropBoard(); acc.rect = null; acc.misses++; }
    if (was !== acc.misses >= 20) chartStatus();
    if (!acc.at || now - acc.at > ACC_WAIT) return;
    if (m.missing) return drawBoard();

    if (d.range !== acc.range) { acc.range = d.range; acc.base.clear(); accLoading(); }
    if (JSON.stringify(d.filters) !== JSON.stringify(acc.filters)) {
      // Our own clicks started the clock already. Anything else came from the stock panel.
      if (acc.load && acc.load.ours) acc.load.ours = false; else accLoading();
      acc.filters = d.filters;
    }
    acc.defs = d.defs; acc.dns = d.dns;
    if (d.line) acc.line = d.line;
    d.cards.forEach((c) => {
      c.at = now;
      acc.cards.set(c.title, c);
      if (c.name === 'threatid' || c.fields.includes('threatid')) c.rows.forEach((r) => { if (r.cells.threatid && /^\d+$/.test(r.cells.tid || '')) acc.tids.set(r.cells.threatid, r.cells.tid); });
    });
    [...acc.cards.values()].forEach((c) => { if (now - c.at > ACC_WAIT) acc.cards.delete(c.title); });
    if (acc.load && (now - acc.load.since > ACC_WAIT || ![...acc.cards.values()].some((c) => cardState(c).pending))) {
      if (now - acc.load.since > ACC_WAIT && acc.filters.length) acc.note = 'Some cards did not reload after the filter change, so they may be out of date.';
      acc.load = null;
    }
    if (!acc.load && !acc.filters.length) {
      acc.note = '';
      d.cards.forEach((c) => acc.base.set(`${acc.tab}|${c.title}`, { metric: metricOf(c), total: cardTotal(c), names: c.rows.map((r) => r.value).join('\n') }));
    }
    drawBoard();
  }

  function accFailed(msg) {
    dropBoard();
    if (++acc.fails < 3) return;
    stopBoard();
    acc.error = `ACC Charts stopped, showing the stock ACC (${String(msg).slice(0, 120)}).`;
    chartStatus();
  }
  function guardAcc(fn) { try { fn(); return true; } catch (e) { accFailed((e && e.message) || e); return false; } }
  const onAccHash = () => { if (acc.on && !/^#?acc(::|$)/i.test(location.hash)) { closePolicy(); dropBoard(); } };
  const onAccResize = () => { if (acc.on && document.getElementById('z16-accsw')) guardAcc(drawBoard); };
  function startBoard() {
    if (acc.on) return;
    Object.assign(acc, { on: true, fails: 0, misses: 0, error: '', tab: null, cards: new Map(), filters: [], load: null, base: new Map(), at: 0, rect: null, raw: '', note: '' });
    window.addEventListener('hashchange', onAccHash);
    window.addEventListener('resize', onAccResize);
    syncBridge();
  }
  function stopBoard() {
    if (!acc.on) return;
    acc.on = false; acc.misses = 0;
    window.removeEventListener('hashchange', onAccHash);
    window.removeEventListener('resize', onAccResize);
    closePolicy();
    dropBoard();
    syncBridge();
  }

  // ==================================================================
  //  Turning the chart features on and off
  // ==================================================================
  const ruleMenu = { on: false, error: '' };
  function startMenu() {
    if (ruleMenu.on) return;
    ruleMenu.on = true;
    syncBridge();
  }
  function stopMenu() {
    if (!ruleMenu.on) return;
    ruleMenu.on = false;
    hideJump();
    syncBridge();
  }
  function onView(m) {
    if (m.state === 'opening') jumpNote('Opening the ACC...');
    else if (m.state === 'timeout') jumpNote('The ACC filter panel did not show up, so no filter was added.', { close: true });
    else if (m.state === 'refused') jumpNote('The ACC did not take that filter. Any filters it had before were cleared.', { close: true });
    else if (m.state === 'done') hideJump();
  }
  function onBridge(m) {
    if (m.op === 'view') { if (ruleMenu.on) onView(m); return; }
    if (m.op === 'menu-fail') {
      if (!ruleMenu.on) return;
      stopMenu();
      ruleMenu.error = `View in ACC stopped (${String(m.msg).slice(0, 120)}).`;
      chartStatus();
      return;
    }
    if (m.op === 'jump') { if (charts.on || acc.on) onJump(m); return; }
    if (charts.on && m.op === 'widgets' && Array.isArray(m.list)) {
      if (guardCharts(() => syncWidgets(m.list))) charts.fails = 0;
      // Treemaps on the dashboard but none we know. Allow a few passes, a widget can be halfway through a rebuild.
      const was = charts.misses >= 3;
      charts.misses = !m.list.length && m.unmatched > 0 ? charts.misses + 1 : 0;
      if (was !== charts.misses >= 3) chartStatus();
    } else if (charts.on && m.op === 'fail') chartsFailed(m.msg);
    else if (acc.on && m.op === 'acc') { if (guardAcc(() => syncAcc(m))) acc.fails = 0; }
    else if (acc.on && m.op === 'acc-fail') accFailed(m.msg);
    else if (acc.on && m.op === 'acc-note') acc.note = 'PAN-OS did not take every filter back. Check the stock filter panel, excluded values most of all.';
  }
  // These features share the bridge and the stylesheet. The last one out turns off the light.
  function syncBridge() {
    if (!charts.on && !acc.on && !ruleMenu.on) {
      hideJump();
      if (bridge.ready) bridge.send({ op: 'stop' });
      const css = document.getElementById('z16-chart-css');
      if (css) css.remove();
      return;
    }
    putStyle('z16-chart-css', CHART_CSS);
    bridge.onmessage = onBridge;
    bridge.open((ok) => {
      if (!charts.on && !acc.on && !ruleMenu.on) return;
      if (ok) return bridge.send({ op: 'start', charts: charts.on, acc: acc.on, menu: ruleMenu.on });
      const why = 'This page blocked the chart code (CSP), so the stock charts stay.';
      if (charts.on) charts.error = why; else if (acc.on) acc.error = why;
      if (ruleMenu.on) ruleMenu.error = 'This page blocked the code that adds View in ACC (CSP).';
      stopCharts();
      stopBoard();
      stopMenu();
      chartStatus();
    });
  }
  function startCharts() {
    if (charts.on) return;
    charts.on = true; charts.fails = 0; charts.error = '';
    syncBridge();
  }
  function stopCharts() {
    if (!charts.on) return;
    charts.on = false; charts.misses = 0;
    dropAll();
    syncBridge();
  }
  function applyCharts() {
    charts.error = ''; acc.error = ''; ruleMenu.error = '';
    const main = active && fpMain();
    if (cfg.global.charts && main) startCharts(); else stopCharts();
    if (cfg.global.board && main) startBoard(); else stopBoard();
    if (cfg.global.accMenu && main) startMenu(); else stopMenu();
    chartStatus();
  }
  function chartStatus() {
    const r = $('z16-menustatus');
    if (r) { r.textContent = ruleMenu.error; r.style.display = ruleMenu.error ? '' : 'none'; }
    const s = $('z16-chartstatus');
    if (!s) return;
    const zone = hostCfg().tapZone;
    const msg = [
      charts.error, acc.error,
      charts.misses >= 3 ? 'There are treemaps on this dashboard, but none has a title sonap knows, so the stock charts stay.' : '',
      acc.misses >= 20 ? 'The ACC is open, but sonap can\'t find its cards or filter panel, so the stock view stays.' : '',
      zone && !queryOk(zone) ? 'That zone name has quotes or parentheses in it, so it is left out of searches.' : ''
    ].filter(Boolean).join(' ');
    s.textContent = msg;
    s.style.display = msg ? '' : 'none';
  }

  // ===================================
  //  Boot
  // ===================================
  // Two copies, say one per userscript manager, would fight over the same page. The first one to start marks the
  // page and later ones stay out. Copies older than 1.2.1 don't know about the mark.
  let mine = false;
  function claim() {
    const root = document.documentElement;
    if (mine || !root) return true;
    if (root.hasAttribute('data-z16-on')) {
      console.warn('sonap is already running on this page, so this copy is staying off. Check your userscript managers for a second install.');
      return false;
    }
    root.setAttribute('data-z16-on', '');
    mine = true;
    return true;
  }
  function teardown() {
    if (mine) { document.documentElement.removeAttribute('data-z16-on'); mine = false; }
    stopCharts();
    stopBoard();
    stopMenu();
    ['z16-panos-dark', 'z16-ui', 'z16-dm-btn', 'z16-dm-panel', 'z16-ribbon', 'z16-stripe', 'z16-envtab', 'z16-docs', 'z16-keys']
      .forEach((id) => { const el = document.getElementById(id); if (el) el.remove(); });
    document.documentElement.classList.remove('z16-dark');
    active = false;
  }
  function activate(kind) {
    if (!claim()) return;
    isLogin = kind === 'login';
    active = true;
    if (!isKnown()) remember(true);
    refresh();
    buildUi();
    if (isLogin) {
      // The banner can render a beat after load, so start typing once its <pre> exists.
      const startTw = () => { const pre = document.querySelector('#motd pre'); if (pre && !pre.dataset.z16tw) { pre.dataset.z16tw = '1'; typewriter(); } };
      startTw();
      const obs = new MutationObserver(() => { stripYellow(); if (!document.getElementById('z16-devname')) renderLoginExtras(); startTw(); });
      obs.observe(document.body, { childList: true, subtree: true });
      setTimeout(() => obs.disconnect(), 5000);
    } else if (kind === 'docs') {
      watchDocs();
    } else {
      if (kind === 'api') keepDarkBars();
      watchPostLogin();
      if (kind === 'main') applyCharts();
    }
  }
  function giveUp() {
    if (!active) return;
    teardown();
    if (!isPanPath) remember(false);
  }

  if (!isBlocked()) {
    // Known firewall: style immediatly so there's no white flash, confirm after load.
    if (isKnown() && claim()) { active = true; if (document.documentElement) refresh(); }

    const start = () => {
      if (fpLogin()) return activate('login');
      if (fpApi()) return activate('api');
      if (fpDocs()) return activate('docs');
      if (!hasExtAssets()) return giveUp();
      // ExtJS builds the header/footer after load; give it upto 15s to show up.
      const started = Date.now();
      const poll = setInterval(() => {
        if (fpMain()) { clearInterval(poll); activate('main'); }
        else if (Date.now() - started > 15000) { clearInterval(poll); giveUp(); }
      }, 250);
    };
    // Userscript managers can start us late, and on a small page this event may have already fired.
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }

  if (mq && mq.addEventListener) mq.addEventListener('change', () => { if (active && cfg.global.mode === 'auto') refresh(); });

  document.addEventListener('keydown', (e) => {
    // On a Mac, Option changes the character, so check the physical key too.
    if (active && e.altKey && e.shiftKey && (e.key === 'N' || e.key === 'n' || e.code === 'KeyN') && !isLogin) {
      e.preventDefault();
      cfg.global.mode = wantDark() ? 'light' : 'dark'; save(); refresh();
    }
  });

  try {
    GM_registerMenuCommand('Toggle dark mode', () => { if (!active) return; cfg.global.mode = wantDark() ? 'light' : 'dark'; save(); refresh(); });
    GM_registerMenuCommand('Follow OS theme', () => { if (!active) return; cfg.global.mode = 'auto'; save(); refresh(); });
    GM_registerMenuCommand(isBlocked() ? `Enable on ${HOST}` : `Disable on ${HOST}`, () => {
      cfg.blocked = cfg.blocked || {};
      if (isBlocked()) delete cfg.blocked[HOST]; else { cfg.blocked[HOST] = 1; remember(false); }
      save(); location.reload();
    });
    GM_registerMenuCommand('Reset all settings', () => { cfg = JSON.parse(JSON.stringify(DEFAULTS)); save(); location.reload(); });
  } catch (e) {}
})();