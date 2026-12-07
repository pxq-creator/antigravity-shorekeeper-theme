/**
 * Google Antigravity Desktop Client Engine v4 (Flagship Edition)
 * Theme: Wuthering Waves · Black Shores Shorekeeper (黑海岸 · 守岸人)
 *
 * Architectural upgrades synthesized from top-starred Antigravity OSS projects:
 *  - True underlay mounting inside `.agy-shell` (04_custom-theme-skill / 02_agy-beautify)
 *    with Pre-Baked L-Glass blurred sidebar/titlebar (ZERO live backdrop-filter scroll jank!)
 *  - Authentic Antigravity 2.x semantic CSS tokens & DOM selectors + modal/menu/browser-hole guards
 *  - Seamless native Win32 caption blending via `electronNative.setTitleBarOverlay('#00000000')`
 *  - AI Agent Resonance Reactivity: boosts starlight/butterflies/particles while agent streams,
 *    fires dual cyan-gold acoustic shockwave from composer on turn completion (03_ascii-wallpapers)
 *  - Performance Shield: 30fps default pacing (toggleable 60fps), DPR<=1.5, zero-CPU hidden/blur pause,
 *    streaming-safe MutationObserver, `screen` composite anti-washout
 *  - Dynamic `calmBox` reading-column dimming + optional Shorekeeper AI avatar & butterfly composer ornament
 *  - Native Settings deadlock fix (?settingsOpen=true) + fully isolated Shadow DOM HUD (Alt+Shift+S)
 */

(() => {
  'use strict';

  const VERSION = '4.2.0';
  const STORAGE_KEY = 'agy_shorekeeper_theme_cfg_v4';

  // Clean up any previous version (v1/v2/v3/v4) cleanly before mounting
  if (window.__AGY_SHOREKEEPER_CLEANUP__) {
    try {
      window.__AGY_SHOREKEEPER_CLEANUP__();
    } catch {}
  }
  [
    'agy-sk-bg-layer',
    'agy-shorekeeper-style',
    'agy-shorekeeper-style-v2',
    'agy-shorekeeper-style-v3',
    'agy-shorekeeper-style-v4',
    'agy-sk-stage',
    'agy-sk-fx-layer',
    'agy-sk-fab',
    'agy-sk-panel',
    'agy-sk-hud-host',
    'agy-sk-splash',
  ].forEach((id) => document.getElementById(id)?.remove());

  window.__AGY_SHOREKEEPER_VER__ = VERSION;

  const DEFAULT_CFG = {
    enabled: true,
    preset: 'ide', // 'ide' | 'silhouette' | 'splash'
    renderMode: 'underlay', // 'underlay' (True Liquid Glass - recommended!) | 'hologram' (screen fallback)
    playIntroOnStart: false, // cold-boot launcher handles startup intro; enable here for in-app replay
    bgOpacity: 0.92,
    dimScrim: 0.34, // subtle dark veil over wallpaper for high readability
    glassBlurPx: 18, // pre-baked L-glass blur radius for sidebar & titlebar
    calmDim: 0.42, // extra soft protection strictly behind active chat reading column
    puppetAmp: 1.15,
    butterflies: 9,
    particles: 72,
    fpsCap: 30, // 30 (battery-friendly) or 60 (ultra-smooth)
    agentReactivity: true,
    avatarOrnament: true,
    composerButterfly: true,
    transparentTitlebar: true,
    // v4.1 Black Shores Soundstage
    bootSoundEnabled: true,
    bootSoundMode: 'voice', // 'voice' | 'orchestral'
    bootSoundVolume: 0.82,
    bgmEnabled: true,
    bgmTrack: 'playlist', // 'playlist' | 'bgm1' | 'bgm2' | 'bgm3'
    bgmVolume: 0.34,
    agentVoiceEnabled: true,
    voiceVolume: 0.82,
    // v4.2 Mochi-Chibi Shorekeeper Companion Pet
    chibiPetEnabled: true,
    chibiPetSize: 168,
  };

  let cfg = { ...DEFAULT_CFG };
  try {
    if (window.__AGY_SK_INITIAL_CONFIG__ && typeof window.__AGY_SK_INITIAL_CONFIG__ === 'object') {
      cfg = { ...cfg, ...window.__AGY_SK_INITIAL_CONFIG__ };
    } else {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      cfg = { ...cfg, ...saved };
    }
  } catch {}

  let saveTimer = 0;
  const saveCfg = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    } catch {}
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        if (typeof window.__agyShorekeeperSave === 'function') {
          window.__agyShorekeeperSave(JSON.stringify(cfg));
        }
      } catch {}
    }, 120);
  };

  // Expose live config update hook for external sidecar sync without re-mounting
  window.__AGY_SHOREKEEPER_APPLY_CONFIG__ = (nextCfg) => {
    if (!nextCfg || typeof nextCfg !== 'object') return;
    const presetChanged = nextCfg.preset && nextCfg.preset !== cfg.preset;
    const glassChanged =
      nextCfg.glassBlurPx !== undefined && nextCfg.glassBlurPx !== cfg.glassBlurPx ||
      nextCfg.dimScrim !== undefined && nextCfg.dimScrim !== cfg.dimScrim;
    cfg = { ...cfg, ...nextCfg };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    } catch {}
    if ((presetChanged || glassChanged) && puppet.ready) {
      bakeLGlass();
    }
    syncHostAndCss();
    syncHudFromCfg();
    soundstage.syncFromCfg();
    if (typeof window.__AGY_SK_SYNC_PET__ === 'function') window.__AGY_SK_SYNC_PET__();
  };

  const PRESETS = {
    ide: { star: { x: 0.822, y: 0.356 }, piano: { x: 0.745, y: 0.898 } },
    silhouette: { star: { x: 0.706, y: 0.39 }, piano: { x: 0.72, y: 0.842 } },
    splash: { star: { x: 0.502, y: 0.456 }, piano: { x: 0.502, y: 0.86 } },
  };

  const AVATAR_URI = window.__SHOREKEEPER_AVATAR_URI__ || '';
  const BUTTERFLY_SVG_URI =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 48"><defs><radialGradient id="g" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="#e8fbff"/><stop offset="55%" stop-color="#6ee7ff" stop-opacity=".9"/><stop offset="100%" stop-color="#4e7dff" stop-opacity=".2"/></radialGradient></defs><path d="M32 24 C23 8, 6 6, 8 20 C10 27, 21 28, 32 25 C43 28, 54 27, 56 20 C58 6, 41 8, 32 24 Z" fill="url(#g)"/><path d="M32 25 C22 27, 15 36, 21 42 C26 45, 30 36, 32 28 C34 36, 38 45, 43 42 C49 36, 42 27, 32 25 Z" fill="#7ce8ff" fill-opacity=".68"/><ellipse cx="32" cy="25" rx="1.6" ry="7" fill="#fff"/></svg>`
    );

  // ===== 1. Native Settings Deadlock Guard (from 01_chuanban) =====
  const onSettingsClickCapture = (e) => {
    const btn = e.target?.closest?.('[data-testid="settings-button"]');
    if (!btn) return;
    if (!document.querySelector('[role="dialog"]') && window.location.search.includes('settingsOpen=true')) {
      try {
        const u = new URL(window.location.href);
        u.searchParams.delete('settingsOpen');
        u.searchParams.delete('settingsScreen');
        window.history.replaceState(null, '', u.pathname + u.search + u.hash);
      } catch {}
    }
  };
  document.addEventListener('click', onSettingsClickCapture, true);

  // ===== 2. Native Win32 Titlebar Overlay Synchronization =====
  function syncTitlebar(hiddenForSplash = false) {
    const nat = window.electronNative;
    if (!nat || typeof nat.setTitleBarOverlay !== 'function' || nat.customWindowControls === true) return;
    try {
      const bar = document.querySelector('[data-testid="title-menu-bar"]');
      const h = bar ? Math.max(24, Math.min(48, Math.round(bar.getBoundingClientRect().height))) : 36;
      if (hiddenForSplash) {
        nat.setTitleBarOverlay({ color: '#00000000', symbolColor: '#00000000', height: h });
      } else if (cfg.enabled && cfg.transparentTitlebar) {
        nat.setTitleBarOverlay({ color: '#00000000', symbolColor: '#dff4ff', height: h });
      } else {
        const cs = getComputedStyle(document.documentElement);
        const bg = cs.getPropertyValue('--sidebar').trim() || '#141720';
        const fg = cs.getPropertyValue('--foreground').trim() || '#e5edf7';
        nat.setTitleBarOverlay({ color: bg, symbolColor: fg, height: h });
      }
    } catch {}
  }

  // ===== 3. Pre-Baked L-Glass Engine (Zero Live Backdrop Blur Scroll Jank!) =====
  let bakedGlassDataUri = '';
  function bakeLGlass() {
    const rig = puppet.rigs.get(cfg.preset);
    if (!rig || !rig.bgImg) return;
    try {
      const off = document.createElement('canvas');
      off.width = 640;
      off.height = 360;
      const octx = off.getContext('2d');
      octx.fillStyle = '#040814';
      octx.fillRect(0, 0, off.width, off.height);
      const blur = Math.max(2, Math.round((cfg.glassBlurPx / 1920) * 640 * 1.4));
      octx.filter = `blur(${blur}px) saturate(1.22)`;
      // Draw slight bleed to eliminate blurred edges
      const pad = blur * 2;
      octx.drawImage(rig.bgImg, -pad, -pad, off.width + pad * 2, off.height + pad * 2);
      octx.filter = 'none';
      // Deep Tethys translucent glass tint
      const g = octx.createLinearGradient(0, 0, 0, off.height);
      g.addColorStop(0, `rgba(6, 13, 28, ${(0.58 + cfg.dimScrim * 0.25).toFixed(3)})`);
      g.addColorStop(1, `rgba(4, 9, 22, ${(0.68 + cfg.dimScrim * 0.22).toFixed(3)})`);
      octx.fillStyle = g;
      octx.fillRect(0, 0, off.width, off.height);
      bakedGlassDataUri = off.toDataURL('image/webp', 0.82);
      document.documentElement.style.setProperty('--agy-sk-lglass', `url("${bakedGlassDataUri}")`);
    } catch {}
  }

  // ===== 4. Shell Layout & CalmBox Metrics (ResizeObserver, Zero Layout Thrash) =====
  let calmRect = null; // { left, right, top, bottom }
  function syncShellMetrics() {
    const shell = document.querySelector('.agy-shell');
    const hdr =
      document.querySelector('.agy-shell > .shrink-0') ||
      document.querySelector('[data-testid="title-menu-bar"]');
    const sidebar =
      document.querySelector('[data-testid="sidebar-split"] > div:first-child') ||
      document.querySelector('[data-testid="conversation-list-sidebar"]') ||
      document.querySelector('.agy-shell aside');

    const hdrH = hdr ? Math.round(hdr.getBoundingClientRect().height) : 38;
    const sideW = sidebar ? Math.round(sidebar.getBoundingClientRect().width) : 0;

    document.documentElement.style.setProperty('--agy-sk-hdr-h', `${hdrH}px`);
    document.documentElement.style.setProperty('--agy-sk-sidebar-w', `${sideW}px`);

    // Detect embedded WCV browser hole so we never cover native webviews
    const hasHole =
      document.body.getAttribute('data-has-browser-hole') === 'true' ||
      document.body.getAttribute('data-has-drawer-browser-hole') === 'true' ||
      document.body.getAttribute('data-has-three-layer-browser-hole') === 'true';
    document.documentElement.setAttribute('data-agy-sk-hole', hasHole ? '1' : '0');

    // Measure live chat column for calmBox reading protection
    const chatCol =
      document.querySelector('.surface-composer') ||
      document.querySelector('[data-testid="conversation-view"]') ||
      document.querySelector('[data-main-content-body]');
    if (chatCol) {
      const r = chatCol.getBoundingClientRect();
      if (r.width > 180) {
        calmRect = {
          left: Math.max(sideW, r.left - 24),
          right: Math.min(window.innerWidth * 0.72, r.right + 24),
          top: hdrH,
          bottom: window.innerHeight,
        };
      }
    }

    // Re-attach stage inside `.agy-shell` when in true underlay mode
    const targetParent = cfg.renderMode === 'underlay' && shell ? shell : document.body;
    if (stage.parentElement !== targetParent) {
      if (targetParent === shell) targetParent.prepend(stage);
      else targetParent.appendChild(stage);
    }
  }

  // ===== 5. Core Stylesheet (Real Antigravity 2.x Selectors + Liquid Glass + Safety Guards) =====
  const styleEl = document.createElement('style');
  styleEl.id = 'agy-shorekeeper-style-v4';
  document.head.appendChild(styleEl);

  function syncHostAndCss() {
    const isUnderlay = cfg.renderMode === 'underlay';
    const hasShell = Boolean(document.querySelector('.agy-shell'));
    const useTrueUnderlay = isUnderlay && hasShell;

    document.documentElement.setAttribute('data-agy-sk-v4', cfg.enabled ? 'on' : 'off');
    document.documentElement.setAttribute('data-agy-sk-mode', useTrueUnderlay ? 'underlay' : 'hologram');

    const op = cfg.enabled ? cfg.bgOpacity.toFixed(2) : '0';

    styleEl.textContent = `
      /* ===== Stage Canvas Container ===== */
      #agy-sk-stage {
        position: ${useTrueUnderlay ? 'absolute' : 'fixed'} !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        z-index: ${useTrueUnderlay ? 0 : 999980} !important;
        pointer-events: none !important;
        mix-blend-mode: ${useTrueUnderlay ? 'normal' : 'screen'} !important;
        opacity: ${op} !important;
        transition: opacity 0.35s ease !important;
        overflow: hidden !important;
      }
      html[data-agy-sk-hole="1"] #agy-sk-stage {
        opacity: 0 !important;
      }
      #agy-sk-stage canvas {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        display: block !important;
      }
      /* Dedicated Top-Layer Screen-Blended Stellarealm Pulse FX Canvas (0% cost when idle!) */
      #agy-sk-fx-layer {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        z-index: 999990 !important;
        pointer-events: none !important;
        mix-blend-mode: screen !important;
        display: none;
      }

      ${
        cfg.enabled && useTrueUnderlay
          ? `
      /* ===== Authentic Antigravity 2.x True Underlay & Pre-Baked L-Glass ===== */
      html[data-agy-sk-v4="on"] {
        --background: rgba(5, 10, 22, 0.25);
        --shell-canvas: transparent;
        --border: rgba(126, 240, 255, 0.14);
        --sash-line: rgba(126, 240, 255, 0.14);
        --primary: #74e8ff;
        --link: #8ceeff;
      }

      html[data-agy-sk-v4="on"] .agy-shell {
        position: relative !important;
        isolation: isolate !important;
        background-color: #040814 !important;
      }

      /* Pre-baked blurred L-Glass clipped strictly to Titlebar + Left Sidebar (0 scroll lag!) */
      html[data-agy-sk-v4="on"]:not([data-agy-sk-hole="1"]) .agy-shell::before {
        content: "" !important;
        position: absolute !important;
        inset: 0 !important;
        z-index: 1 !important;
        pointer-events: none !important;
        background-image: var(--agy-sk-lglass, none) !important;
        background-size: cover !important;
        background-position: center !important;
        clip-path: polygon(
          0 0,
          100% 0,
          100% var(--agy-sk-hdr-h, 38px),
          var(--agy-sk-sidebar-w, 0px) var(--agy-sk-hdr-h, 38px),
          var(--agy-sk-sidebar-w, 0px) 100%,
          0 100%
        ) !important;
        border-right: 1px solid rgba(126, 240, 255, 0.1) !important;
      }

      /* Keep content panes & chrome cleanly above wallpaper (z:0) and L-glass (z:1) */
      html[data-agy-sk-v4="on"] .agy-shell > div:not(#agy-sk-stage) {
        position: relative;
        z-index: 2;
      }
      html[data-agy-sk-v4="on"] .agy-shell > .shrink-0 {
        z-index: 90 !important;
        background: transparent !important;
        border-bottom: 1px solid rgba(126, 240, 255, 0.12) !important;
      }
      html[data-agy-sk-v4="on"] [data-testid="title-menu-bar"] {
        background: transparent !important;
        backdrop-filter: none !important;
      }

      /* Transparent inner structural shells so Shorekeeper puppet shines through */
      html[data-agy-sk-v4="on"] .agy-inset-shell,
      html[data-agy-sk-v4="on"] .agy-sheet,
      html[data-agy-sk-v4="on"] [data-main-content-body],
      html[data-agy-sk-v4="on"] [data-side-panel-body],
      html[data-agy-sk-v4="on"] [data-testid="conversation-view"],
      html[data-agy-sk-v4="on"] div.agy-home,
      html[data-agy-sk-v4="on"] .browser-hole-opaque > .flex-1.min-h-0,
      html[data-agy-sk-v4="on"] .agy-shell .bg-background:not(.settings-modal-container):not([role="dialog"]):not([role="menu"]):not([data-select-popup]),
      html[data-agy-sk-v4="on"] .agy-shell .bg-sidebar:not(.surface-opaque):not([role="menu"]):not([role="dialog"]),
      html[data-agy-sk-v4="on"] .agy-shell aside:not(.surface-opaque) {
        background-color: transparent !important;
        background-image: none !important;
      }

      /* Remove opaque bottom scroll fade band above composer */
      html[data-agy-sk-v4="on"] .absolute.bottom-0.z-10.pointer-events-none {
        background: transparent !important;
        background-image: none !important;
      }

      /* Translucent deep-sea reading cards (NO live backdrop-filter on scrolling chat list!) */
      html[data-agy-sk-v4="on"] [data-testid="agent-response"] {
        position: relative !important;
        background: rgba(6, 13, 28, 0.62) !important;
        border: 1px solid rgba(126, 240, 255, 0.14) !important;
        border-radius: 14px !important;
        padding: 14px 18px !important;
        box-shadow: 0 8px 28px rgba(2, 6, 18, 0.36) !important;
      }
      html[data-agy-sk-v4="on"] [data-testid="user-message-bubble"],
      html[data-agy-sk-v4="on"] .agy-user-bubble {
        background: rgba(18, 42, 78, 0.66) !important;
        border: 1px solid rgba(126, 240, 255, 0.24) !important;
      }
      html[data-agy-sk-v4="on"] .surface-composer,
      html[data-agy-sk-v4="on"] .surface-composer-card {
        position: relative !important;
        background: rgba(6, 14, 30, 0.78) !important;
        border-color: rgba(126, 240, 255, 0.28) !important;
        box-shadow: 0 12px 36px rgba(2, 6, 18, 0.55), 0 0 24px rgba(110, 231, 255, 0.08) !important;
      }
      html[data-agy-sk-v4="on"] [data-testid="planner-response-text"] {
        overflow-x: clip !important;
      }

      /* Protect modals, dropdowns, popovers, and Lexical slash-command menus */
      html[data-agy-sk-v4="on"] .settings-modal-container,
      html[data-agy-sk-v4="on"] [role="dialog"]:not(#agy-sk-splash),
      html[data-agy-sk-v4="on"] [role="menu"],
      html[data-agy-sk-v4="on"] [data-select-popup],
      html[data-agy-sk-v4="on"] [data-mention-menu],
      html[data-agy-sk-v4="on"] .surface-opaque.bg-sidebar,
      html[data-agy-sk-v4="on"] .agy-fastpick,
      html[data-agy-sk-v4="on"] .quick-input-widget {
        background-color: rgba(10, 16, 30, 0.96) !important;
        border-color: rgba(126, 240, 255, 0.22) !important;
      }
      html[data-agy-sk-v4="on"] .pdfViewer,
      html[data-agy-sk-v4="on"] iframe,
      html[data-agy-sk-v4="on"] .monaco-editor {
        isolation: isolate !important;
      }
      `
          : ''
      }

      ${
        cfg.enabled && cfg.avatarOrnament && AVATAR_URI
          ? `
      /* Shorekeeper AI Response Avatar Flourish */
      html[data-agy-sk-v4="on"] [data-testid="agent-response"]::before {
        content: "" !important;
        position: absolute !important;
        top: -12px !important;
        left: 14px !important;
        width: 28px !important;
        height: 28px !important;
        border-radius: 999px !important;
        background-image: url("${AVATAR_URI}") !important;
        background-size: cover !important;
        background-position: center !important;
        border: 1.5px solid rgba(126, 240, 255, 0.72) !important;
        box-shadow: 0 0 12px rgba(110, 231, 255, 0.55) !important;
        pointer-events: none !important;
      }
      `
          : ''
      }

      ${
        cfg.enabled && cfg.composerButterfly
          ? `
      /* Glowing Crystal Butterfly perched delicately on Composer corner */
      html[data-agy-sk-v4="on"] .surface-composer::after {
        content: "" !important;
        position: absolute !important;
        top: -15px !important;
        right: 16px !important;
        width: 28px !important;
        height: 21px !important;
        background-image: url("${BUTTERFLY_SVG_URI}") !important;
        background-size: contain !important;
        background-repeat: no-repeat !important;
        pointer-events: none !important;
        filter: drop-shadow(0 0 8px rgba(110, 231, 255, 0.75)) !important;
        opacity: 0.92 !important;
      }
      `
          : ''
      }

      /* Scrollbar accent */
      html[data-agy-sk-v4="on"] *::-webkit-scrollbar-thumb {
        background: rgba(110, 231, 255, 0.24) !important;
        border-radius: 999px !important;
      }

      /* Fullscreen Splash Replay Overlay */
      #agy-sk-splash {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        z-index: 2147483645 !important;
        background: #030610 !important;
        opacity: 1;
        transition: opacity 0.65s ease, transform 0.65s ease, filter 0.65s ease;
        overflow: hidden;
      }
      #agy-sk-splash.fade-out {
        opacity: 0 !important;
        transform: scale(1.035) !important;
        filter: blur(4px) !important;
        pointer-events: none !important;
      }
      #agy-sk-splash canvas {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        display: block !important;
      }
      #agy-sk-splash-title {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        padding: 90px 24px 11vh;
        background: linear-gradient(to top, rgba(3, 6, 16, 0.9) 0%, rgba(3, 6, 16, 0.5) 55%, transparent 100%);
        text-align: center;
        pointer-events: none;
        font-family: "Segoe UI", "Microsoft YaHei", sans-serif;
        z-index: 3;
      }
      #agy-sk-splash-kicker {
        font-size: 12px;
        letter-spacing: 0.42em;
        color: rgba(168, 228, 255, 0.86);
        text-shadow: 0 0 18px rgba(100, 220, 255, 0.65);
        margin-bottom: 10px;
      }
      #agy-sk-splash-brand {
        font-size: clamp(28px, 4vw, 58px);
        font-weight: 300;
        letter-spacing: 0.36em;
        text-indent: 0.36em;
        background: linear-gradient(90deg, #dff4ff 0%, #ffffff 35%, #9cf2ff 50%, #f3dfb1 70%, #dff4ff 100%);
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        filter: drop-shadow(0 0 22px rgba(106, 224, 255, 0.65));
      }
      #agy-sk-splash-sub {
        margin-top: 10px;
        font-size: 11px;
        letter-spacing: 0.46em;
        color: rgba(235, 210, 155, 0.82);
      }
      #agy-sk-splash-skip {
        position: absolute;
        right: 28px;
        bottom: 24px;
        z-index: 4;
        background: rgba(6, 12, 26, 0.65);
        border: 1px solid rgba(126, 240, 255, 0.4);
        color: #dff7ff;
        padding: 7px 14px;
        border-radius: 999px;
        font-size: 11px;
        letter-spacing: 0.16em;
        cursor: pointer;
      }
    `;

    syncTitlebar(false);
  }

  // ===== 6. Stage & Puppet Engine =====
  const stage = document.createElement('div');
  stage.id = 'agy-sk-stage';
  const mainCanvas = document.createElement('canvas');
  stage.appendChild(mainCanvas);
  (document.querySelector('.agy-shell') || document.body).prepend(stage);

  const ctx = mainCanvas.getContext('2d', { alpha: false });
  const fxCanvas = document.createElement('canvas');
  fxCanvas.id = 'agy-sk-fx-layer';
  document.body.appendChild(fxCanvas);
  const fxCtx = fxCanvas.getContext('2d', { alpha: true });
  let fxCanvasVisible = false;
  const puppet = new window.CutoutPuppetEngine();

  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = Math.min(window.devicePixelRatio || 1, 1.5); // DPR cap <= 1.5 per 03_ascii-wallpapers

  const onResize = () => {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    mainCanvas.width = Math.round(W * DPR);
    mainCanvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    fxCanvas.width = Math.round(W * DPR);
    fxCanvas.height = Math.round(H * DPR);
    fxCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    syncShellMetrics();
  };
  onResize();
  window.addEventListener('resize', onResize);

  // ===== 7. AI Agent Resonance Detection (Thinking Acceleration + Stellarealm Completion Pulse) =====
  let agentActive = false;
  let energy = 0; // 0 (idle) -> 1 (agent streaming/thinking)
  let pulseWave = 0; // 1 -> 0 over 2.65s Stellarealm expansion
  let deferredPulse = false;

  // Dynamic burst pools for Stellarealm Resonance Pulse (20 crystal butterflies + 56 comet sparks)
  let pulseSparks = [];
  let pulseButterflies = [];
  const triggerResonancePulse = () => {
    pulseWave = 1.0;
    pulseSparks = Array.from({ length: 56 }, (_, i) => {
      const ang = (i / 56) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      const spd = 190 + Math.random() * 520;
      return {
        ang,
        spd,
        swirl: (Math.random() - 0.5) * 0.95,
        size: 1.4 + Math.random() * 2.6,
        tail: 18 + Math.random() * 44,
        gold: i % 3 === 0,
        star: i % 7 === 0,
        phase: Math.random() * Math.PI * 2,
      };
    });
    pulseButterflies = Array.from({ length: 20 }, (_, i) => {
      const ang = (i / 20) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
      return {
        ang,
        radSpd: 140 + Math.random() * 320,
        swirl: (i % 2 === 0 ? 1 : -1) * (0.45 + Math.random() * 0.55),
        lift: 55 + Math.random() * 115,
        scale: 0.65 + Math.random() * 0.85,
        flap: 9.5 + Math.random() * 5.0,
        phase: Math.random() * Math.PI * 2,
      };
    });
  };

  const detectAgentActive = () => {
    if (!cfg.agentReactivity) return false;
    return Boolean(
      document.querySelector(
        '[data-testid="input-cancel-button"], button[aria-label="Stop execution"], [data-testid*="running-"], [data-testid="status-loading-spinner"]'
      )
    );
  };

  const relayExternalPetState = (st) => {
    try {
      if (typeof window.__agyShorekeeperPetState === 'function') window.__agyShorekeeperPetState(st);
    } catch {}
    if (typeof window.__AGY_SK_PET_AI_EVENT__ === 'function') window.__AGY_SK_PET_AI_EVENT__(st);
  };

  const agentPollTimer = setInterval(() => {
    if (!cfg.enabled || !cfg.agentReactivity) return;
    const nowActive = detectAgentActive();
    if (!agentActive && nowActive) {
      // Agent just started executing -> Smartphone '?' thinking pose + optional Shorekeeper acknowledgement
      relayExternalPetState('thinking');
      if (cfg.agentVoiceEnabled && !document.hidden) soundstage.triggerAgentVoice('start');
    } else if (agentActive && !nowActive) {
      // Agent just finished a turn -> unleash Stellarealm Resonance Pulse + Chibi Pet happy jump + delivery whisper!
      relayExternalPetState('complete');
      if (document.hidden) deferredPulse = true;
      else {
        triggerResonancePulse();
        if (cfg.agentVoiceEnabled) soundstage.triggerAgentVoice('complete');
      }
    }
    agentActive = nowActive;
  }, 500);

  const onVisibilityChange = () => {
    if (!document.hidden && deferredPulse) {
      deferredPulse = false;
      triggerResonancePulse();
    }
    syncTitlebar(false);
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  // ===== 8. Particles & Butterflies (Anti-Washout `screen` Blending) =====
  const particles = Array.from({ length: 100 }, (_, i) => ({
    x: i % 3 === 0 ? 0.54 + Math.random() * 0.45 : Math.random(),
    y: Math.random(),
    vy: 0.02 + Math.random() * 0.036,
    phase: Math.random() * Math.PI * 2,
    size: 1.0 + Math.random() * 1.9,
    gold: Math.random() < 0.24,
  }));

  const butterflies = Array.from({ length: 16 }, () => ({
    x: 0.56 + Math.random() * 0.4,
    y: Math.random(),
    vy: 0.02 + Math.random() * 0.03,
    amp: 0.02 + Math.random() * 0.045,
    freq: 0.55 + Math.random() * 0.7,
    flap: 6.2 + Math.random() * 3.8,
    scale: 0.52 + Math.random() * 0.68,
    phase: Math.random() * Math.PI * 2,
  }));

  function drawStarFlare(ctx2d, cx, cy, intensity, w, h, t) {
    const pulse = 0.86 + 0.14 * Math.sin(t * 2.5);
    const a = Math.min(1, intensity * pulse);
    ctx2d.save();
    ctx2d.globalCompositeOperation = 'screen'; // prevents harsh whiteout clipping (from 06_antigravity-splash)
    const sw = w * 0.36;
    const hg = ctx2d.createLinearGradient(cx - sw, cy, cx + sw, cy);
    hg.addColorStop(0, 'rgba(90,220,255,0)');
    hg.addColorStop(0.44, `rgba(165,240,255,${(0.46 * a).toFixed(3)})`);
    hg.addColorStop(0.5, `rgba(255,255,255,${(0.85 * a).toFixed(3)})`);
    hg.addColorStop(0.56, `rgba(165,240,255,${(0.46 * a).toFixed(3)})`);
    hg.addColorStop(1, 'rgba(90,220,255,0)');
    ctx2d.fillStyle = hg;
    ctx2d.fillRect(cx - sw, cy - 2.5, sw * 2, 5);
    ctx2d.restore();
  }

  function drawButterflySprite(ctx2d, x, y, sc, flap, alpha) {
    if (alpha <= 0.01) return;
    ctx2d.save();
    ctx2d.translate(x, y);
    ctx2d.scale(sc, sc);
    ctx2d.globalCompositeOperation = 'screen';
    const sq = 0.28 + 0.72 * Math.abs(Math.cos(flap));
    for (const d of [-1, 1]) {
      ctx2d.save();
      ctx2d.scale(d * sq, 1);
      ctx2d.fillStyle = `rgba(126, 238, 255, ${alpha.toFixed(3)})`;
      ctx2d.beginPath();
      ctx2d.moveTo(0, 0);
      ctx2d.bezierCurveTo(5, -12, 16, -13, 15, -3);
      ctx2d.bezierCurveTo(13, 2, 5, 3, 0, 1);
      ctx2d.fill();
      ctx2d.restore();
    }
    ctx2d.restore();
  }

  // ===== 9. Main Render Loop (30/60fps Pacing + Zero-Cost Pause) =====
  let running = true;
  let rafId = 0;
  let lastDrawMs = 0;
  let simTime = 0;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function renderWallpaperLoop(now) {
    if (!running) return;
    rafId = requestAnimationFrame(renderWallpaperLoop);

    if (!cfg.enabled || document.hidden || !puppet.ready) return;
    if (document.documentElement.getAttribute('data-agy-sk-hole') === '1') return;

    const minFrameMs = cfg.fpsCap >= 55 ? 15 : 32; // 30fps battery mode or 60fps
    if (now - lastDrawMs < minFrameMs) return;
    const dt = Math.min(Math.max((now - lastDrawMs) / 1000, 0.001), 0.1);
    lastDrawMs = now;

    // Ease agent resonance energy & 2.65s Stellarealm pulse
    const targetEnergy = agentActive ? 1.0 : 0.0;
    energy += (targetEnergy - energy) * Math.min(1, dt * (agentActive ? 2.4 : 1.1));
    if (pulseWave > 0) pulseWave = Math.max(0, pulseWave - dt / 2.65);

    const speedBoost = 1.0 + energy * 0.65;
    simTime += reducedMotion ? dt * 0.15 : dt * speedBoost;

    const preset = PRESETS[cfg.preset] || PRESETS.ide;
    ctx.fillStyle = '#040814';
    ctx.fillRect(0, 0, W, H);

    puppet.render(ctx, {
      key: cfg.preset,
      time: simTime,
      W,
      H,
      scale: 1.022 + 0.004 * Math.sin(simTime * 0.6283),
      alpha: 1.0,
      puppetAmp: reducedMotion ? 0 : cfg.puppetAmp * (1.0 + energy * 0.22),
    });

    // Global soft scrim for dark readability
    if (cfg.dimScrim > 0.01) {
      ctx.fillStyle = `rgba(3, 7, 17, ${cfg.dimScrim.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }

    // CalmBox dynamic reading-column protection (dims only behind chat text, keeps Shorekeeper crisp!)
    if (cfg.calmDim > 0.01 && calmRect && cfg.preset !== 'splash') {
      const cw = calmRect.right - calmRect.left;
      const cg = ctx.createLinearGradient(calmRect.left, 0, calmRect.right + 90, 0);
      cg.addColorStop(0, `rgba(4, 8, 18, ${cfg.calmDim.toFixed(3)})`);
      cg.addColorStop(0.78, `rgba(4, 8, 18, ${(cfg.calmDim * 0.85).toFixed(3)})`);
      cg.addColorStop(1, 'rgba(4, 8, 18, 0)');
      ctx.fillStyle = cg;
      ctx.fillRect(calmRect.left, calmRect.top, cw + 90, H - calmRect.top);
    }

    // Anamorphic chest starlight (pulses brighter while AI Agent thinks!)
    const bob = Math.sin(simTime * 1.2566) * (cfg.preset === 'silhouette' ? 11.5 : 5.5) * cfg.puppetAmp;
    drawStarFlare(ctx, preset.star.x * W, preset.star.y * H - bob, 0.52 + energy * 0.36, W, H, simTime);

    // Ascending antigravity particles
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const pCount = Math.min(cfg.particles, particles.length);
    for (let i = 0; i < pCount; i++) {
      const p = particles[i];
      let y = (p.y - simTime * p.vy) % 1;
      if (y < 0) y += 1;
      const x = p.x + Math.sin(simTime * 0.8 + p.phase) * 0.012;
      const a = Math.sin(y * Math.PI) * (0.42 + 0.35 * Math.sin(simTime * 2.4 + p.phase)) * (1 + energy * 0.3);
      ctx.fillStyle = p.gold
        ? `rgba(242,216,158,${Math.min(0.95, a).toFixed(3)})`
        : `rgba(126,238,255,${Math.min(0.95, a).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x * W, y * H, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Glowing crystal butterflies
    const bCount = Math.min(cfg.butterflies, butterflies.length);
    for (let i = 0; i < bCount; i++) {
      const b = butterflies[i];
      let y = (b.y - simTime * b.vy) % 1;
      if (y < 0) y += 1;
      const x = b.x + Math.sin(simTime * b.freq + b.phase) * b.amp;
      drawButterflySprite(ctx, x * W, y * H, b.scale, simTime * b.flap + b.phase, Math.sin(y * Math.PI) * (0.76 + energy * 0.2));
    }

    // Helper: crisp 4-point luminous diamond star
    function drawDiamondStar(c2, x, y, r, alpha, color = 'rgba(220,250,255,') {
      if (alpha <= 0.01 || r <= 0.5) return;
      c2.save();
      c2.translate(x, y);
      c2.fillStyle = `${color}${alpha.toFixed(3)})`;
      c2.beginPath();
      c2.moveTo(0, -r);
      c2.quadraticCurveTo(0, 0, r * 0.85, 0);
      c2.quadraticCurveTo(0, 0, 0, r);
      c2.quadraticCurveTo(0, 0, -r * 0.85, 0);
      c2.quadraticCurveTo(0, 0, 0, -r);
      c2.fill();
      c2.restore();
    }

    // ===== Stellarealm Cinematic Resonance Liberation Pulse ("终末星域 · 协星调律") =====
    // Drawn on dedicated top-layer `mix-blend-mode: screen` FX canvas so it blazes over chat cards & UI!
    if (pulseWave > 0.008) {
      if (!fxCanvasVisible) {
        fxCanvas.style.display = 'block';
        fxCanvasVisible = true;
      }
      fxCtx.clearRect(0, 0, W, H);
      const pctx = fxCtx;

      const prog = 1 - pulseWave; // 0 -> 1
      const easeOut = 1 - Math.pow(1 - prog, 3);
      const easeQuad = 1 - Math.pow(1 - prog, 2);
      const fade = Math.pow(pulseWave, 0.78) * Math.min(1, prog * 9);
      const maxDim = Math.max(W, H);

      // Anchor visually between Shorekeeper's chest starlight and central workspace stage
      const ox = preset.star.x * W * 0.62 + W * 0.5 * 0.38;
      const oy = preset.star.y * H * 0.55 + H * 0.56 * 0.45;
      const sx = preset.star.x * W;
      const sy = preset.star.y * H - bob;

      pctx.save();
      pctx.globalCompositeOperation = 'lighter';

      // 1. Atmospheric Stellarealm Viewport Rim Shimmer (ethereal cyan-violet aurora around edges)
      const rimA = Math.sin(Math.min(1, prog * 1.4) * Math.PI) * 0.28;
      if (rimA > 0.01) {
        const edgeG = pctx.createRadialGradient(ox, oy, maxDim * 0.16, ox, oy, maxDim * 0.78);
        edgeG.addColorStop(0, 'rgba(110, 235, 255, 0)');
        edgeG.addColorStop(0.68, `rgba(68, 168, 255, ${(rimA * 0.45).toFixed(3)})`);
        edgeG.addColorStop(0.92, `rgba(126, 240, 255, ${(rimA * 0.95).toFixed(3)})`);
        edgeG.addColorStop(1, `rgba(238, 212, 152, ${(rimA * 0.55).toFixed(3)})`);
        pctx.fillStyle = edgeG;
        pctx.fillRect(0, 0, W, H);
      }

      // 2. Volumetric Galactic Energy Shockwave Band (lush radial halo, NOT a thin flat wire!)
      const rMain = 36 + easeOut * maxDim * 0.62;
      const bandW = Math.max(26, 86 * (1 - prog * 0.45));
      const rIn = Math.max(1, rMain - bandW);
      const waveG = pctx.createRadialGradient(ox, oy, rIn, ox, oy, rMain + bandW * 0.35);
      waveG.addColorStop(0, 'rgba(60, 145, 255, 0)');
      waveG.addColorStop(0.45, `rgba(82, 175, 255, ${(fade * 0.24).toFixed(3)})`);
      waveG.addColorStop(0.76, `rgba(145, 242, 255, ${(fade * 0.58).toFixed(3)})`);
      waveG.addColorStop(0.84, `rgba(255, 255, 255, ${(fade * 0.88).toFixed(3)})`);
      waveG.addColorStop(0.91, `rgba(242, 218, 158, ${(fade * 0.50).toFixed(3)})`);
      waveG.addColorStop(1, 'rgba(110, 231, 255, 0)');
      pctx.fillStyle = waveG;
      pctx.beginPath();
      pctx.arc(ox, oy, rMain + bandW * 0.35, 0, Math.PI * 2);
      pctx.fill();

      // Secondary trailing indigo-gold astral ripple
      if (prog > 0.08) {
        const p2 = (prog - 0.08) / 0.92;
        const r2 = 20 + (1 - Math.pow(1 - p2, 2.6)) * maxDim * 0.46;
        const f2 = (1 - p2) * fade * 0.72;
        const g2 = pctx.createRadialGradient(ox, oy, Math.max(1, r2 - 42), ox, oy, r2 + 16);
        g2.addColorStop(0, 'rgba(115, 130, 255, 0)');
        g2.addColorStop(0.65, `rgba(155, 190, 255, ${(f2 * 0.28).toFixed(3)})`);
        g2.addColorStop(0.82, `rgba(242, 216, 154, ${(f2 * 0.68).toFixed(3)})`);
        g2.addColorStop(1, 'rgba(242, 216, 154, 0)');
        pctx.fillStyle = g2;
        pctx.beginPath();
        pctx.arc(ox, oy, r2 + 16, 0, Math.PI * 2);
        pctx.fill();
      }

      // 3. Rotating Tethys Astrolabe Constellation & 64 Acoustic Spectrum Ticks
      const rAstro = 44 + easeOut * Math.min(W, H) * 0.42;
      const rot1 = prog * 0.95;
      const rot2 = -prog * 0.62;
      pctx.save();
      pctx.translate(ox, oy);

      pctx.save();
      pctx.rotate(rot1);
      for (let k = 0; k < 64; k++) {
        const a = (k / 64) * Math.PI * 2;
        const amp = (0.3 + 0.7 * Math.abs(Math.sin(a * 4 - prog * 14) * Math.cos(a * 3 + prog * 9))) * (22 * fade + 6);
        const isMajor = k % 8 === 0;
        pctx.strokeStyle = isMajor
          ? `rgba(248, 226, 168, ${(fade * 0.88).toFixed(3)})`
          : `rgba(128, 240, 255, ${(fade * 0.56).toFixed(3)})`;
        pctx.lineWidth = isMajor ? 2.1 : 1.15;
        pctx.beginPath();
        pctx.moveTo(Math.cos(a) * (rAstro - 4), Math.sin(a) * (rAstro - 4));
        pctx.lineTo(Math.cos(a) * (rAstro + amp), Math.sin(a) * (rAstro + amp));
        pctx.stroke();
      }

      const rOct = rAstro * 0.78;
      pctx.strokeStyle = `rgba(244, 218, 156, ${(fade * 0.46).toFixed(3)})`;
      pctx.lineWidth = 1.3;
      for (let sq = 0; sq < 2; sq++) {
        pctx.beginPath();
        for (let v = 0; v <= 4; v++) {
          const va = (v * Math.PI) / 2 + (sq * Math.PI) / 4;
          const vx = Math.cos(va) * rOct;
          const vy = Math.sin(va) * rOct;
          if (v === 0) pctx.moveTo(vx, vy);
          else pctx.lineTo(vx, vy);
        }
        pctx.stroke();
      }
      for (let v = 0; v < 8; v++) {
        const va = (v * Math.PI) / 4;
        drawDiamondStar(pctx, Math.cos(va) * rOct, Math.sin(va) * rOct, 8 + 7 * fade, fade * 0.92, v % 2 === 0 ? 'rgba(255,244,204,' : 'rgba(180,246,255,');
      }
      pctx.restore();

      pctx.save();
      pctx.rotate(rot2);
      for (let arc = 0; arc < 4; arc++) {
        const startA = arc * (Math.PI * 0.5) + 0.15;
        pctx.strokeStyle = arc % 2 === 0
          ? `rgba(130, 242, 255, ${(fade * 0.74).toFixed(3)})`
          : `rgba(246, 222, 162, ${(fade * 0.64).toFixed(3)})`;
        pctx.lineWidth = 2.6 * fade;
        pctx.beginPath();
        pctx.arc(0, 0, rAstro * 0.92, startA, startA + 0.78);
        pctx.stroke();
      }
      pctx.restore();
      pctx.restore();

      // 4. 3D Perspective Stellarealm Piano-Wave Domain Floor
      pctx.save();
      pctx.translate(ox, Math.min(H * 0.88, oy + H * 0.28));
      pctx.scale(1, 0.26);
      const rFloor = 60 + easeOut * Math.min(W, H) * 0.62;
      const floorKeys = 36;
      for (let i = 0; i < floorKeys; i++) {
        const ka = (i / floorKeys) * Math.PI * 2 + prog * 1.4;
        const glow = Math.pow(0.5 + 0.5 * Math.sin(i * 0.85 - prog * 16), 2);
        if (glow < 0.25) continue;
        pctx.strokeStyle = i % 3 === 0
          ? `rgba(246, 222, 162, ${(glow * fade * 0.78).toFixed(3)})`
          : `rgba(126, 242, 255, ${(glow * fade * 0.84).toFixed(3)})`;
        pctx.lineWidth = 7 * fade;
        pctx.beginPath();
        pctx.arc(0, 0, rFloor, ka, ka + 0.11);
        pctx.stroke();
      }
      pctx.restore();

      // 5. Ignition Anamorphic Cinema Lens Flare + Vertical Starlight Pillar + Chest Resonance Beam!
      const flash = Math.pow(Math.max(0, 1 - prog * 2.0), 1.55);
      if (flash > 0.01) {
        const fh = Math.max(3, 14 * flash);
        const fg = pctx.createLinearGradient(0, oy, W, oy);
        fg.addColorStop(0, 'rgba(90,220,255,0)');
        fg.addColorStop(Math.max(0.05, ox / W - 0.35), `rgba(105,228,255,${(0.32 * flash).toFixed(3)})`);
        fg.addColorStop(Math.min(0.95, Math.max(0.05, ox / W)), `rgba(255,255,255,${(0.95 * flash).toFixed(3)})`);
        fg.addColorStop(Math.min(0.95, ox / W + 0.35), `rgba(242,218,158,${(0.36 * flash).toFixed(3)})`);
        fg.addColorStop(1, 'rgba(90,220,255,0)');
        pctx.fillStyle = fg;
        pctx.fillRect(0, oy - fh * 0.5, W, fh);

        const vLen = H * 0.42 * flash;
        const vg = pctx.createLinearGradient(ox, oy - vLen, ox, oy + vLen);
        vg.addColorStop(0, 'rgba(126,240,255,0)');
        vg.addColorStop(0.5, `rgba(245,253,255,${(0.88 * flash).toFixed(3)})`);
        vg.addColorStop(1, 'rgba(126,240,255,0)');
        pctx.fillStyle = vg;
        pctx.fillRect(ox - 2.5, oy - vLen, 5, vLen * 2);

        const beamG = pctx.createLinearGradient(sx, sy, ox, oy);
        beamG.addColorStop(0, `rgba(255,255,255,${(0.9 * flash).toFixed(3)})`);
        beamG.addColorStop(0.5, `rgba(126,240,255,${(0.65 * flash).toFixed(3)})`);
        beamG.addColorStop(1, `rgba(242,218,158,${(0.85 * flash).toFixed(3)})`);
        pctx.strokeStyle = beamG;
        pctx.lineWidth = 3.2 * flash;
        pctx.beginPath();
        pctx.moveTo(sx, sy);
        pctx.lineTo(ox, oy);
        pctx.stroke();

        drawDiamondStar(pctx, ox, oy, 48 * flash + 12, flash * 0.96, 'rgba(255,255,255,');
        drawDiamondStar(pctx, sx, sy, 36 * flash + 8, flash * 0.92, 'rgba(215,252,255,');
      }

      // 6. 56 Spiraling Comet-Tailed Antigravity Star Sparks
      for (let i = 0; i < pulseSparks.length; i++) {
        const sp = pulseSparks[i];
        const dist = easeOut * sp.spd * 1.18;
        const aCur = sp.ang + sp.swirl * easeQuad;
        const px = ox + Math.cos(aCur) * dist;
        const py = oy + Math.sin(aCur) * dist - easeQuad * 42;
        const distPrev = Math.max(0, dist - sp.tail * (1 - prog * 0.45));
        const aPrev = sp.ang + sp.swirl * Math.max(0, easeQuad - 0.08);
        const tx = ox + Math.cos(aPrev) * distPrev;
        const ty = oy + Math.sin(aPrev) * distPrev - Math.max(0, easeQuad - 0.08) * 42;
        const tw = (0.6 + 0.4 * Math.sin(prog * 18 + sp.phase)) * fade;
        if (tw <= 0.02) continue;

        const sg = pctx.createLinearGradient(tx, ty, px, py);
        sg.addColorStop(0, 'rgba(110,231,255,0)');
        sg.addColorStop(1, sp.gold ? `rgba(250,226,164,${tw.toFixed(3)})` : `rgba(170,248,255,${tw.toFixed(3)})`);
        pctx.strokeStyle = sg;
        pctx.lineWidth = sp.size * 0.85;
        pctx.beginPath();
        pctx.moveTo(tx, ty);
        pctx.lineTo(px, py);
        pctx.stroke();

        if (sp.star) {
          drawDiamondStar(pctx, px, py, sp.size * 3.4, tw, sp.gold ? 'rgba(255,240,195,' : 'rgba(225,252,255,');
        } else {
          pctx.fillStyle = sp.gold ? `rgba(255,238,185,${tw.toFixed(3)})` : `rgba(220,252,255,${tw.toFixed(3)})`;
          pctx.beginPath();
          pctx.arc(px, py, sp.size, 0, Math.PI * 2);
          pctx.fill();
        }
      }

      // 7. 20 Glowing Blue Crystal Butterflies Erupting Outward in Spiral Flight!
      for (let i = 0; i < pulseButterflies.length; i++) {
        const bf = pulseButterflies[i];
        const dist = 18 + easeOut * bf.radSpd * 1.25;
        const aCur = bf.ang + bf.swirl * easeQuad;
        const bx = ox + Math.cos(aCur) * dist;
        const by = oy + Math.sin(aCur) * dist - easeQuad * bf.lift;
        const bAlpha = fade * (0.78 + 0.22 * Math.sin(prog * 12 + bf.phase));
        const ba = pctx.createRadialGradient(bx, by, 1, bx, by, 22 * bf.scale);
        ba.addColorStop(0, `rgba(155,245,255,${(bAlpha * 0.55).toFixed(3)})`);
        ba.addColorStop(1, 'rgba(70,180,255,0)');
        pctx.fillStyle = ba;
        pctx.beginPath();
        pctx.arc(bx, by, 22 * bf.scale, 0, Math.PI * 2);
        pctx.fill();
        drawButterflySprite(pctx, bx, by, bf.scale * (0.9 + 0.35 * (1 - prog)), simTime * bf.flap + bf.phase, bAlpha);
      }

      pctx.restore();
    } else if (fxCanvasVisible) {
      fxCtx.clearRect(0, 0, W, H);
      fxCanvas.style.display = 'none';
      fxCanvasVisible = false;
    }
  }
  rafId = requestAnimationFrame(renderWallpaperLoop);

  // ===== 9.5. Zero-CSP Black Shores Soundstage Engine (Web Audio decodeAudioData) =====
  // Pure in-memory Base64 -> ArrayBuffer -> AudioContext decoding:
  // ZERO network requests, ZERO media-src/connect-src CSP exposure!
  const BGM_LABELS = {
    bgm1: '泰缇斯之底 (人声主题曲)',
    bgm2: '漂泊的终点 (守岸人钢琴曲)',
    bgm3: '黑海岸夜海独白 (4min海浪)',
  };

  function b64ToArrayBuffer(b64) {
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  const soundstage = (() => {
    let ac = null;
    let isMaster = window.__AGY_SK_IS_AUDIO_MASTER__ !== false;
    let destroyed = false;
    let gestureUnlocked = false;

    const bootBufCache = new Map(); // 'voice' | 'orchestral' -> AudioBuffer
    const bgmBufCache = new Map(); // 'bgm1' | 'bgm2' | 'bgm3' -> AudioBuffer
    const voiceBufCache = new Map(); // capsuleId -> AudioBuffer
    const rxBuffers = new Map(); // trackId -> { total, parts, count }
    const requestedTracks = new Set();

    let bgmGain = null;
    let bgmSource = null;
    let activeTrackId = null; // 'bgm1' | 'bgm2' | 'bgm3'
    let playlistIndex = 0; // alternates bgm2 (piano) <-> bgm1 (vocal)
    let isDucked = false;

    let bootSource = null;
    let bootGain = null;
    let voiceSource = null;
    let voiceGain = null;
    let captionTimer = 0;

    const roleCooldowns = { start: 0, complete: 0 };
    const roleCursor = { start: 0, complete: 0, pulse: 0, ambient: 0, all: 0 };
    const capsules = Array.isArray(window.__SHOREKEEPER_VOICE_CAPSULES__)
      ? window.__SHOREKEEPER_VOICE_CAPSULES__
      : [];

    const ensureCtx = () => {
      if (destroyed) return null;
      if (!ac) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ac = new AudioCtx();
        bgmGain = ac.createGain();
        bgmGain.gain.value = 0.0001;
        bgmGain.connect(ac.destination);
        bootGain = ac.createGain();
        bootGain.gain.value = cfg.bootSoundVolume ?? 0.82;
        bootGain.connect(ac.destination);
        voiceGain = ac.createGain();
        voiceGain.gain.value = cfg.voiceVolume ?? 0.82;
        voiceGain.connect(ac.destination);
      }
      if (ac.state === 'suspended') {
        ac.resume().then(() => {
          gestureUnlocked = true;
          updateAudioStatusUi();
        }).catch(() => {});
      } else {
        gestureUnlocked = true;
      }
      return ac;
    };

    const getTargetBgmVol = () => {
      if (!cfg.enabled || !cfg.bgmEnabled || !isMaster) return 0.0001;
      const base = Math.max(0.0001, Math.min(1, cfg.bgmVolume ?? 0.34));
      return isDucked ? Math.max(0.0001, base * 0.16) : base;
    };

    const rampBgmGain = (target, sec = 0.75) => {
      if (!ac || !bgmGain) return;
      try {
        const now = ac.currentTime;
        bgmGain.gain.cancelScheduledValues(now);
        bgmGain.gain.setValueAtTime(Math.max(0.0001, bgmGain.gain.value), now);
        bgmGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, target), now + sec);
      } catch {}
    };

    const setDucked = (duck) => {
      isDucked = Boolean(duck);
      rampBgmGain(getTargetBgmVol(), duck ? 0.22 : 0.85);
    };

    const updateAudioStatusUi = () => {
      if (typeof window.__AGY_SK_UPDATE_AUDIO_UI__ === 'function') {
        window.__AGY_SK_UPDATE_AUDIO_UI__({
          isMaster,
          unlocked: gestureUnlocked && ac?.state === 'running',
          activeTrackId,
          activeTrackLabel: activeTrackId ? BGM_LABELS[activeTrackId] : '',
          loading: Boolean(cfg.bgmEnabled && isMaster && !activeTrackId && requestedTracks.size > 0),
        });
      }
    };

    const showCaption = (text, durationSec = 4.2) => {
      if (!text || typeof window.__AGY_SK_SHOW_CAPTION__ !== 'function') return;
      clearTimeout(captionTimer);
      window.__AGY_SK_SHOW_CAPTION__(text, true);
      captionTimer = setTimeout(() => {
        window.__AGY_SK_SHOW_CAPTION__('', false);
      }, Math.max(2200, Math.round(durationSec * 1000) + 650));
    };

    const pickDesiredTrack = () => {
      if (cfg.bgmTrack === 'bgm1' || cfg.bgmTrack === 'bgm2' || cfg.bgmTrack === 'bgm3') {
        return cfg.bgmTrack;
      }
      // 'playlist': alternates Music 2 (Shorekeeper Piano) and Music 1 (Tethys Vocal)
      return playlistIndex % 2 === 0 ? 'bgm2' : 'bgm1';
    };

    const requestTrackFromDaemon = (trackId) => {
      if (bgmBufCache.has(trackId) || requestedTracks.has(trackId)) return;
      if (typeof window.__agyShorekeeperAudioReq === 'function') {
        requestedTracks.add(trackId);
        updateAudioStatusUi();
        try {
          window.__agyShorekeeperAudioReq(trackId);
        } catch {}
      }
    };

    const stopBgmSource = (fadeSec = 0.5) => {
      const old = bgmSource;
      bgmSource = null;
      activeTrackId = null;
      if (old) {
        try {
          old.onended = null;
          rampBgmGain(0.0001, fadeSec);
          setTimeout(() => {
            try { old.stop(); old.disconnect(); } catch {}
          }, Math.round(fadeSec * 1000) + 60);
        } catch {}
      }
      updateAudioStatusUi();
    };

    const startTrackPlayback = (trackId) => {
      if (destroyed || !isMaster || !cfg.enabled || !cfg.bgmEnabled) return;
      const ctxA = ensureCtx();
      if (!ctxA) return;
      const buf = bgmBufCache.get(trackId);
      if (!buf) {
        requestTrackFromDaemon(trackId);
        return;
      }
      if (activeTrackId === trackId && bgmSource) {
        rampBgmGain(getTargetBgmVol(), 0.4);
        updateAudioStatusUi();
        return;
      }
      // Cleanly swap active source with smooth crossfade
      if (bgmSource) {
        try {
          bgmSource.onended = null;
          bgmSource.stop();
          bgmSource.disconnect();
        } catch {}
        bgmSource = null;
      }
      const src = ctxA.createBufferSource();
      src.buffer = buf;
      src.loop = cfg.bgmTrack !== 'playlist';
      src.connect(bgmGain);
      bgmGain.gain.cancelScheduledValues(ctxA.currentTime);
      bgmGain.gain.setValueAtTime(0.0001, ctxA.currentTime);
      src.start(0);
      bgmSource = src;
      activeTrackId = trackId;
      rampBgmGain(getTargetBgmVol(), 1.1);
      src.onended = () => {
        if (destroyed || bgmSource !== src) return;
        bgmSource = null;
        activeTrackId = null;
        if (cfg.bgmEnabled && cfg.bgmTrack === 'playlist' && isMaster) {
          playlistIndex = (playlistIndex + 1) % 2;
          syncFromCfg();
        }
      };
      // Preload partner track in playlist mode so transitions are gapless
      if (cfg.bgmTrack === 'playlist') {
        const nextId = trackId === 'bgm2' ? 'bgm1' : 'bgm2';
        setTimeout(() => requestTrackFromDaemon(nextId), 1500);
      }
      updateAudioStatusUi();
    };

    const syncFromCfg = () => {
      if (destroyed) return;
      if (bootGain && ac) bootGain.gain.value = cfg.bootSoundVolume ?? 0.82;
      if (voiceGain && ac) voiceGain.gain.value = cfg.voiceVolume ?? 0.82;

      if (!cfg.enabled || !cfg.bgmEnabled || !isMaster) {
        stopBgmSource(0.45);
        return;
      }
      const desired = pickDesiredTrack();
      if (bgmSource && activeTrackId === desired) {
        bgmSource.loop = cfg.bgmTrack !== 'playlist';
        rampBgmGain(getTargetBgmVol(), 0.35);
        updateAudioStatusUi();
      } else if (bgmBufCache.has(desired)) {
        startTrackPlayback(desired);
      } else {
        requestTrackFromDaemon(desired);
      }
    };

    const receiveChunk = (trackId, idx, total, chunk) => {
      if (destroyed) return;
      let entry = rxBuffers.get(trackId);
      if (!entry || entry.total !== total) {
        entry = { total, parts: new Array(total), count: 0 };
        rxBuffers.set(trackId, entry);
      }
      if (entry.parts[idx] === undefined) entry.count++;
      entry.parts[idx] = chunk;
      if (entry.count === total) {
        rxBuffers.delete(trackId);
        const fullB64 = entry.parts.join('');
        const ctxA = ensureCtx();
        if (!ctxA) return;
        const ab = b64ToArrayBuffer(fullB64);
        ctxA.decodeAudioData(ab).then((audioBuf) => {
          if (destroyed) return;
          bgmBufCache.set(trackId, audioBuf);
          requestedTracks.delete(trackId);
          if (cfg.enabled && cfg.bgmEnabled && isMaster && pickDesiredTrack() === trackId) {
            startTrackPlayback(trackId);
          } else {
            updateAudioStatusUi();
          }
        }).catch(() => {
          requestedTracks.delete(trackId);
        });
      }
    };

    const stopBootSound = () => {
      if (bootSource) {
        try {
          bootSource.onended = null;
          bootSource.stop();
          bootSource.disconnect();
        } catch {}
        bootSource = null;
      }
      if (!voiceSource) setDucked(false);
    };

    const playBootSound = async (force = false) => {
      if (destroyed || (!force && !cfg.bootSoundEnabled)) return;
      const mode = cfg.bootSoundMode === 'orchestral' ? 'orchestral' : 'voice';
      const b64 =
        mode === 'voice' && window.__SHOREKEEPER_BOOT_AUDIO_VOICE_B64__
          ? window.__SHOREKEEPER_BOOT_AUDIO_VOICE_B64__
          : window.__SHOREKEEPER_BOOT_AUDIO_B64__;
      if (!b64) return;
      const ctxA = ensureCtx();
      if (!ctxA) return;
      stopBootSound();
      try {
        let buf = bootBufCache.get(mode);
        if (!buf) {
          buf = await ctxA.decodeAudioData(b64ToArrayBuffer(b64));
          bootBufCache.set(mode, buf);
        }
        if (destroyed) return;
        setDucked(true);
        bootGain.gain.value = cfg.bootSoundVolume ?? 0.82;
        const src = ctxA.createBufferSource();
        src.buffer = buf;
        src.connect(bootGain);
        bootSource = src;
        src.onended = () => {
          if (bootSource === src) {
            bootSource = null;
            if (!voiceSource) setDucked(false);
          }
        };
        src.start(0);
        if (mode === 'voice') {
          setTimeout(() => {
            if (bootSource === src) showCaption('欢迎回家，漂泊者。', 3.4);
          }, 760);
        }
      } catch {}
    };

    const stopVoice = () => {
      if (voiceSource) {
        try {
          voiceSource.onended = null;
          voiceSource.stop();
          voiceSource.disconnect();
        } catch {}
        voiceSource = null;
      }
      if (!bootSource) setDucked(false);
    };

    const playVoice = async (idOrRole = 'random') => {
      if (destroyed || !capsules.length) return null;
      let cap = capsules.find((c) => c.id === idOrRole);
      if (!cap) {
        const pool =
          idOrRole === 'random'
            ? capsules
            : capsules.filter((c) => c.role === idOrRole);
        const list = pool.length ? pool : capsules;
        const key = roleCursor[idOrRole] !== undefined ? idOrRole : 'all';
        cap = list[roleCursor[key] % list.length];
        roleCursor[key] = (roleCursor[key] + 1) % list.length;
      }
      if (!cap || !cap.b64) return null;

      const ctxA = ensureCtx();
      if (!ctxA) return cap;
      stopVoice();
      try {
        let buf = voiceBufCache.get(cap.id);
        if (!buf) {
          buf = await ctxA.decodeAudioData(b64ToArrayBuffer(cap.b64));
          voiceBufCache.set(cap.id, buf);
        }
        if (destroyed) return cap;
        setDucked(true);
        voiceGain.gain.value = cfg.voiceVolume ?? 0.82;
        const src = ctxA.createBufferSource();
        src.buffer = buf;
        src.connect(voiceGain);
        voiceSource = src;
        src.onended = () => {
          if (voiceSource === src) {
            voiceSource = null;
            if (!bootSource) setDucked(false);
          }
        };
        src.start(0);
        showCaption(cap.text, cap.dur || buf.duration || 4.0);
      } catch {}
      return cap;
    };

    const triggerAgentVoice = (role) => {
      if (!isMaster || !cfg.agentVoiceEnabled || bootSource) return;
      const now = Date.now();
      const minGap = role === 'start' ? 25000 : 12000;
      if (now - (roleCooldowns[role] || 0) < minGap) return;
      roleCooldowns[role] = now;
      void playVoice(role);
    };

    const nextTrack = () => {
      if (cfg.bgmTrack === 'playlist') {
        playlistIndex = (playlistIndex + 1) % 2;
      } else {
        const order = ['bgm1', 'bgm2', 'bgm3'];
        cfg.bgmTrack = order[(order.indexOf(cfg.bgmTrack) + 1) % order.length];
        saveCfg();
        syncHudFromCfg();
      }
      if (!cfg.bgmEnabled) {
        cfg.bgmEnabled = true;
        saveCfg();
        syncHudFromCfg();
      }
      syncFromCfg();
    };

    const setAudioMaster = (flag) => {
      const next = Boolean(flag);
      if (next === isMaster) return;
      isMaster = next;
      syncFromCfg();
      updateAudioStatusUi();
    };

    const onUserGesture = () => {
      if (destroyed) return;
      const ctxA = ensureCtx();
      if (ctxA && ctxA.state === 'suspended') {
        ctxA.resume().then(() => {
          gestureUnlocked = true;
          syncFromCfg();
          updateAudioStatusUi();
        }).catch(() => {});
      } else {
        gestureUnlocked = true;
        if (cfg.enabled && cfg.bgmEnabled && isMaster && !bgmSource) {
          syncFromCfg();
        }
        updateAudioStatusUi();
      }
    };
    window.addEventListener('pointerdown', onUserGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onUserGesture, { capture: true, passive: true });

    const destroy = () => {
      destroyed = true;
      clearTimeout(captionTimer);
      window.removeEventListener('pointerdown', onUserGesture, { capture: true });
      window.removeEventListener('keydown', onUserGesture, { capture: true });
      stopBootSound();
      stopVoice();
      stopBgmSource(0.05);
      try { ac?.close(); } catch {}
      ac = null;
    };

    return {
      syncFromCfg,
      receiveChunk,
      playBootSound,
      stopBootSound,
      playVoice,
      triggerAgentVoice,
      nextTrack,
      setAudioMaster,
      capsules,
      destroy,
    };
  })();

  window.__AGY_SK_RX_AUDIO_CHUNK__ = soundstage.receiveChunk;
  window.__AGY_SHOREKEEPER_SET_AUDIO_MASTER__ = soundstage.setAudioMaster;
  window.__AGY_SHOREKEEPER_PREVIEW_BOOT__ = () => soundstage.playBootSound(true);
  window.__AGY_SHOREKEEPER_NEXT_BGM__ = () => soundstage.nextTrack();
  window.__AGY_SHOREKEEPER_PLAY_VOICE__ = (idOrRole) => soundstage.playVoice(idOrRole || 'random');

  // ===== 10. In-App Pure Canvas Cutout Puppet Splash Replay =====
  let activeSplashCleanup = null;

  function playSplashOverlay() {
    if (activeSplashCleanup) {
      activeSplashCleanup();
      activeSplashCleanup = null;
    }

    syncTitlebar(true);
    const wrap = document.createElement('div');
    wrap.id = 'agy-sk-splash';
    const sCanvas = document.createElement('canvas');
    sCanvas.width = window.innerWidth;
    sCanvas.height = window.innerHeight;

    const titleWrap = document.createElement('div');
    titleWrap.id = 'agy-sk-splash-title';
    titleWrap.style.opacity = '0';
    titleWrap.innerHTML = `
      <div id="agy-sk-splash-kicker">THE BLACK SHORES // TETHYS SYSTEM</div>
      <div id="agy-sk-splash-brand">ANTIGRAVITY</div>
      <div id="agy-sk-splash-sub">SHOREKEEPER RESONANCE PROTOCOL</div>
    `;
    const skip = document.createElement('button');
    skip.id = 'agy-sk-splash-skip';
    skip.textContent = 'SKIP INTRO (ESC) ▸';

    wrap.appendChild(sCanvas);
    wrap.appendChild(titleWrap);
    wrap.appendChild(skip);
    document.body.appendChild(wrap);

    const sCtx = sCanvas.getContext('2d', { alpha: false });
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const sm = (e0, e1, x) => {
      const u = clamp((x - e0) / (e1 - e0), 0, 1);
      return u * u * (3 - 2 * u);
    };

    let closed = false;
    let sRaf = 0;
    const t0 = performance.now();
    const DUR = 5.0;

    if (cfg.bootSoundEnabled) {
      void soundstage.playBootSound(false);
    }

    const finish = (immediate = false) => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(sRaf);
      window.removeEventListener('keydown', onKey);
      if (immediate) soundstage.stopBootSound();
      syncTitlebar(false);
      if (immediate) {
        wrap.remove();
      } else {
        wrap.classList.add('fade-out');
        setTimeout(() => wrap.remove(), 680);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape' || e.code === 'Space') finish(false);
    };
    window.addEventListener('keydown', onKey);
    skip.addEventListener('click', () => finish(false));
    wrap.addEventListener('click', (e) => {
      if (e.target === sCanvas || e.target === wrap) finish(false);
    });
    activeSplashCleanup = () => finish(true);

    const tickSplash = (now) => {
      if (closed) return;
      const t = (now - t0) / 1000;
      if (t >= DUR) {
        finish(false);
        return;
      }
      const sw = sCanvas.width;
      const sh = sCanvas.height;
      const cx = sw * 0.502;
      const cy = sh * 0.456;

      sCtx.fillStyle = '#030610';
      sCtx.fillRect(0, 0, sw, sh);

      const waveA = sm(0.05, 0.4, t) * (1 - sm(0.9, 1.45, t));
      if (waveA > 0.01) {
        sCtx.save();
        sCtx.globalCompositeOperation = 'screen';
        sCtx.beginPath();
        for (let i = 0; i <= 120; i++) {
          const u = i / 120;
          const y = sh * 0.5 + Math.sin(u * 18 - t * 4.2) * 24 * Math.pow(Math.sin(u * Math.PI), 1.6);
          if (i === 0) sCtx.moveTo(u * sw, y);
          else sCtx.lineTo(u * sw, y);
        }
        sCtx.strokeStyle = `rgba(126,240,255,${(waveA * 0.9).toFixed(3)})`;
        sCtx.lineWidth = 2;
        sCtx.stroke();
        sCtx.restore();
      }

      const heroA = sm(0.65, 1.5, t) * (1 - sm(3.85, 4.6, t));
      if (heroA > 0.01 && puppet.ready) {
        const zoom = 1.085 - 0.06 * clamp((t - 0.65) / 3.2, 0, 1);
        puppet.render(sCtx, {
          key: 'splash',
          time: t,
          W: sw,
          H: sh,
          scale: zoom,
          alpha: heroA,
          puppetAmp: Math.max(1.0, cfg.puppetAmp),
        });
        sCtx.save();
        sCtx.globalCompositeOperation = 'screen';
        const baseR = Math.min(sw, sh) * 0.3;
        for (let k = 0; k < 3; k++) {
          const cyc = (t * 0.28 + k / 3) % 1;
          const r = baseR * (0.45 + cyc * 0.9);
          const a = Math.sin(cyc * Math.PI) * heroA * 0.44;
          sCtx.strokeStyle = k === 1 ? `rgba(238,212,152,${a.toFixed(3)})` : `rgba(110,231,255,${a.toFixed(3)})`;
          sCtx.lineWidth = 1.6;
          sCtx.beginPath();
          sCtx.arc(cx, cy, r, 0, Math.PI * 2);
          sCtx.stroke();
        }
        sCtx.restore();
      }

      const burst = sm(0.55, 0.85, t) * (1 - sm(0.9, 2.0, t)) * 1.4 + heroA * 0.55;
      drawStarFlare(sCtx, cx, cy, burst, sw, sh, t);

      const fxA = sm(0.5, 1.1, t) * (1 - sm(3.9, 4.6, t));
      for (let i = 0; i < 10; i++) {
        const b = butterflies[i];
        const y = (((b.y - t * b.vy * 1.8) % 1) + 1) % 1;
        const x = b.x + Math.sin(t * b.freq + b.phase) * b.amp;
        drawButterflySprite(sCtx, x * sw, y * sh, b.scale * 1.1, t * b.flap + b.phase, fxA * 0.85);
      }

      titleWrap.style.opacity = (sm(1.2, 1.85, t) * (1 - sm(3.4, 4.15, t))).toFixed(3);
      sRaf = requestAnimationFrame(tickSplash);
    };
    sRaf = requestAnimationFrame(tickSplash);
  }
  window.__AGY_SHOREKEEPER_REPLAY_INTRO__ = playSplashOverlay;

  // ===== 11. Isolated Shadow DOM Floating Control Panel (Alt + Shift + S) =====
  const hudHost = document.createElement('div');
  hudHost.id = 'agy-sk-hud-host';
  hudHost.style.cssText = 'position:fixed;right:16px;bottom:34px;z-index:2147483640;pointer-events:auto;';
  const shadow = hudHost.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host { all: initial; font-family: "Segoe UI", "Microsoft YaHei", system-ui, sans-serif; }
      .fab {
        width: 36px; height: 36px; border-radius: 999px;
        border: 1px solid rgba(126,240,255,0.48); background: rgba(6,14,30,0.84);
        color: #7ef0ff; font-size: 16px; cursor: pointer;
        box-shadow: 0 6px 22px rgba(0,0,0,0.55); transition: transform .18s ease, box-shadow .18s ease;
      }
      .fab:hover { transform: scale(1.08); box-shadow: 0 0 18px rgba(110,231,255,0.5); }
      .panel {
        position: fixed; right: 16px; bottom: 78px; width: 332px; max-height: calc(100vh - 108px); overflow-y: auto;
        padding: 14px 15px; border-radius: 14px;
        background: rgba(7,13,28,0.94); border: 1px solid rgba(126,240,255,0.32);
        color: #eaf6ff; font-size: 12px;
        box-shadow: 0 22px 54px rgba(0,0,0,0.75);
      }
      .panel.hidden { display: none; }
      .head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
      .title { font-size: 13px; font-weight: 600; color: #96f0ff; }
      .hk { font-size: 10px; opacity: .7; }
      .status { font-size: 10.5px; color: #9eeaff; background: rgba(110,231,255,0.1); padding: 5px 8px; border-radius: 6px; margin-bottom: 10px; }
      .divider { height: 1px; background: rgba(126,240,255,0.16); margin: 10px 0; }
      .row { margin-bottom: 9px; }
      .lbl { font-size: 11px; color: rgba(200,224,248,0.72); margin-bottom: 5px; display: flex; justify-content: space-between; align-items: center; }
      .lbl em { font-style: normal; color: #ebd29b; font-size: 10.5px; }
      .btns { display: flex; gap: 5px; flex-wrap: wrap; }
      button.btn {
        flex: 1; min-width: 62px; padding: 6px 7px; border-radius: 7px;
        border: 1px solid rgba(126,240,255,0.24); background: rgba(14,28,56,0.72);
        color: #e6f6ff; font-size: 11px; cursor: pointer; white-space: nowrap;
      }
      button.btn:hover { border-color: rgba(126,240,255,0.65); }
      button.btn.active { background: rgba(110,231,255,0.28); border-color: rgba(126,240,255,0.88); color: #fff; }
      button.btn.gold { border-color: rgba(235,210,155,0.38); color: #f7e6bf; }
      button.btn.gold:hover { background: rgba(235,210,155,0.18); border-color: rgba(235,210,155,0.8); }
      label.rng { display: block; margin-bottom: 7px; }
      label.rng span { display: flex; justify-content: space-between; margin-bottom: 2px; color: rgba(215,236,255,0.88); }
      label.rng em { font-style: normal; color: #7ef0ff; font-family: Consolas, monospace; }
      input[type="range"] { width: 100%; accent-color: #6ee7ff; }
      .checks { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px; font-size: 11px; color: rgba(220,240,255,0.86); }
      .checks label { display: flex; align-items: center; gap: 5px; cursor: pointer; }
      .caption-toast {
        position: fixed; left: 50%; bottom: 92px; transform: translateX(-50%) translateY(10px);
        max-width: min(560px, 82vw); padding: 10px 22px; border-radius: 999px;
        background: linear-gradient(135deg, rgba(6, 15, 36, 0.90), rgba(10, 26, 56, 0.86));
        border: 1px solid rgba(145, 242, 255, 0.58);
        box-shadow: 0 12px 38px rgba(0, 0, 0, 0.72), 0 0 26px rgba(110, 231, 255, 0.28), inset 0 0 14px rgba(242, 218, 158, 0.12);
        color: #f2fbff; font-size: 13.5px; letter-spacing: 0.08em; text-align: center;
        pointer-events: none; opacity: 0; transition: opacity 0.35s ease, transform 0.35s ease;
        z-index: 2147483647;
      }
      .caption-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
      .caption-toast b { color: #8ff0ff; font-weight: 600; margin-right: 8px; text-shadow: 0 0 12px rgba(110,231,255,0.75); }
      .chibi-wrap {
        position: fixed; right: 24px; bottom: 82px; z-index: 2147483635;
        cursor: grab; user-select: none; touch-action: none;
        transition: opacity 0.3s ease;
      }
      .chibi-wrap.dragging { cursor: grabbing; }
      .chibi-wrap.hidden { display: none; }
      .chibi-wrap canvas { display: block; filter: drop-shadow(0 8px 18px rgba(4, 14, 34, 0.55)); }
      .chibi-bubble {
        position: absolute; left: 50%; bottom: calc(100% - 14px);
        transform: translateX(-50%) translateY(6px);
        white-space: nowrap; max-width: 240px; overflow: hidden; text-overflow: ellipsis;
        padding: 5px 12px; border-radius: 999px;
        background: rgba(7, 16, 36, 0.9); border: 1px solid rgba(130, 240, 255, 0.52);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.6), 0 0 14px rgba(110, 231, 255, 0.2);
        color: #eef9ff; font-size: 11.5px; letter-spacing: 0.04em;
        pointer-events: none; opacity: 0; transition: opacity 0.28s ease, transform 0.28s ease;
      }
      .chibi-bubble.show { opacity: 1; transform: translateX(-50%) translateY(0); }
    </style>
    <div class="caption-toast" id="caption-toast"><b>✦ 守岸人</b><span id="caption-text"></span></div>
    <div class="chibi-wrap hidden" id="chibi-wrap" title="守岸人 Q 版桌宠：轻点摸头 · 双击掏手机思考 · 按住自由拖拽">
      <div class="chibi-bubble" id="chibi-bubble"></div>
      <canvas id="chibi-canvas"></canvas>
    </div>
    <button class="fab" id="fab" title="黑海岸 · 守岸人 v4.2 控制台 (Alt+Shift+S)">✦</button>
    <div class="panel hidden" id="panel">
      <div class="head"><span class="title">✦ 黑海岸 · 守岸人 v4.2</span><span class="hk">Alt+Shift+S</span></div>
      <div class="status" id="status">正在解码 18 层独立拆关节图集...</div>

      <div class="row btns">
        <button class="btn" id="btn-enable">● 已开启</button>
        <button class="btn" id="btn-replay">▶ 重播开场</button>
        <button class="btn" id="btn-pulse">◎ 共鸣脉冲</button>
      </div>

      <div class="row">
        <div class="lbl">拆关节木偶预设（背景零扭曲）</div>
        <div class="btns" id="preset-btns">
          <button class="btn" data-p="ide">IDE 留白</button>
          <button class="btn" data-p="silhouette">泰缇斯星环</button>
          <button class="btn" data-p="splash">对称双翼</button>
        </div>
      </div>

      <div class="row">
        <div class="lbl">渲染层级与性能模式</div>
        <div class="btns">
          <button class="btn" id="m-underlay">液态底层(荐)</button>
          <button class="btn" id="m-hologram">全息通透</button>
          <button class="btn" id="m-fps">30 FPS 节能</button>
        </div>
      </div>

      <div class="divider"></div>

      <div class="row">
        <div class="lbl"><span>♪ 黑海岸音律与语音台</span><em id="bgm-now">等待激活</em></div>
        <div class="btns" style="margin-bottom:6px;">
          <button class="btn" id="btn-bgm-toggle">♪ BGM 开启</button>
          <button class="btn" id="btn-bgm-next">⏭ 切歌</button>
          <button class="btn gold" id="btn-whisper" title="快捷键 Alt+Shift+V">✦ 听守岸人轻语</button>
        </div>
        <div class="btns" id="bgm-track-btns" style="margin-bottom:6px;">
          <button class="btn" data-t="playlist">双曲轮播</button>
          <button class="btn" data-t="bgm1">泰缇斯之底</button>
          <button class="btn" data-t="bgm2">漂泊的终点</button>
          <button class="btn" data-t="bgm3">夜海4分独白</button>
        </div>
        <div class="btns" style="margin-bottom:7px;">
          <button class="btn" id="btn-boot-voice">开机: 欢迎回家原声</button>
          <button class="btn" id="btn-boot-orch">开机: 纯高昂管弦</button>
          <button class="btn gold" id="btn-boot-test">♪ 试听</button>
        </div>
        <label class="rng"><span>背景音乐音量 <em id="v-bgm">34%</em></span><input type="range" id="r-bgm" min="0" max="100" /></label>
      </div>

      <div class="divider"></div>

      <label class="rng"><span>壁纸可见度 <em id="v-op">92%</em></span><input type="range" id="r-op" min="15" max="100" /></label>
      <label class="rng"><span>对话区护眼退让 (calmBox) <em id="v-calm">42%</em></span><input type="range" id="r-calm" min="0" max="80" /></label>
      <label class="rng"><span>拆关节木偶幅度 <em id="v-pup">115%</em></span><input type="range" id="r-pup" min="0" max="180" /></label>
      <label class="rng"><span>预烘焙侧栏毛玻璃 <em id="v-blur">18px</em></span><input type="range" id="r-blur" min="4" max="32" /></label>
      <label class="rng"><span>Q 版守岸人桌宠尺寸 <em id="v-pet">168px</em></span><input type="range" id="r-pet" min="110" max="240" /></label>

      <div class="checks">
        <label><input type="checkbox" id="c-pet" /> 守岸人 Q 版桌宠</label>
        <label><input type="checkbox" id="c-agent" /> Agent 共鸣联动</label>
        <label><input type="checkbox" id="c-voice" /> AI 守岸人语音交互</label>
        <label><input type="checkbox" id="c-avatar" /> 守岸人 AI 头像</label>
        <label><input type="checkbox" id="c-bfly" /> 输入框蓝蝶微饰</label>
        <label><input type="checkbox" id="c-title" /> 原生透明标题栏</label>
        <label><input type="checkbox" id="c-boot" /> 重播开场带音效</label>
      </div>
    </div>
  `;
  document.body.appendChild(hudHost);

  const $ = (sel) => shadow.querySelector(sel);
  const panelEl = $('#panel');
  const statusEl = $('#status');
  const captionToast = $('#caption-toast');
  const captionText = $('#caption-text');
  const bgmNowEl = $('#bgm-now');

  window.__AGY_SK_SHOW_CAPTION__ = (text, show) => {
    if (!captionToast || !captionText) return;
    if (show && text) {
      captionText.textContent = text;
      captionToast.classList.add('show');
    } else {
      captionToast.classList.remove('show');
    }
  };

  window.__AGY_SK_UPDATE_AUDIO_UI__ = (st) => {
    if (!bgmNowEl) return;
    if (!cfg.bgmEnabled) {
      bgmNowEl.textContent = '已静音';
    } else if (!st.isMaster) {
      bgmNowEl.textContent = '由主窗口播放';
    } else if (st.loading) {
      bgmNowEl.textContent = '载入音轨中...';
    } else if (st.activeTrackLabel && st.unlocked) {
      bgmNowEl.textContent = st.activeTrackLabel;
    } else {
      bgmNowEl.textContent = '点击窗口激活 BGM';
    }
  };

  function syncHudFromCfg() {
    $('#btn-enable').textContent = cfg.enabled ? '● 已开启' : '○ 已暂停';
    $('#btn-enable').classList.toggle('active', cfg.enabled);
    shadow.querySelectorAll('#preset-btns button').forEach((b) =>
      b.classList.toggle('active', b.dataset.p === cfg.preset)
    );
    $('#m-underlay').classList.toggle('active', cfg.renderMode === 'underlay');
    $('#m-hologram').classList.toggle('active', cfg.renderMode === 'hologram');
    $('#m-fps').textContent = cfg.fpsCap >= 55 ? '60 FPS 极丝滑' : '30 FPS 节能';
    $('#m-fps').classList.toggle('active', cfg.fpsCap >= 55);

    // Soundstage controls
    $('#btn-bgm-toggle').textContent = cfg.bgmEnabled ? '♪ BGM 播放中' : '○ BGM 已静音';
    $('#btn-bgm-toggle').classList.toggle('active', Boolean(cfg.bgmEnabled));
    shadow.querySelectorAll('#bgm-track-btns button').forEach((b) =>
      b.classList.toggle('active', b.dataset.t === cfg.bgmTrack)
    );
    $('#btn-boot-voice').classList.toggle('active', cfg.bootSoundMode !== 'orchestral');
    $('#btn-boot-orch').classList.toggle('active', cfg.bootSoundMode === 'orchestral');
    $('#r-bgm').value = Math.round((cfg.bgmVolume ?? 0.34) * 100);
    $('#v-bgm').textContent = `${Math.round((cfg.bgmVolume ?? 0.34) * 100)}%`;

    $('#r-op').value = Math.round(cfg.bgOpacity * 100);
    $('#v-op').textContent = `${Math.round(cfg.bgOpacity * 100)}%`;
    $('#r-calm').value = Math.round(cfg.calmDim * 100);
    $('#v-calm').textContent = `${Math.round(cfg.calmDim * 100)}%`;
    $('#r-pup').value = Math.round(cfg.puppetAmp * 100);
    $('#v-pup').textContent = `${Math.round(cfg.puppetAmp * 100)}%`;
    $('#r-blur').value = cfg.glassBlurPx;
    $('#v-blur').textContent = `${cfg.glassBlurPx}px`;
    $('#r-pet').value = cfg.chibiPetSize ?? 168;
    $('#v-pet').textContent = `${cfg.chibiPetSize ?? 168}px`;

    $('#c-pet').checked = Boolean(cfg.chibiPetEnabled);
    $('#c-agent').checked = Boolean(cfg.agentReactivity);
    $('#c-voice').checked = Boolean(cfg.agentVoiceEnabled);
    $('#c-avatar').checked = Boolean(cfg.avatarOrnament);
    $('#c-bfly').checked = Boolean(cfg.composerButterfly);
    $('#c-title').checked = Boolean(cfg.transparentTitlebar);
    $('#c-boot').checked = Boolean(cfg.bootSoundEnabled);
  }
  syncHudFromCfg();

  $('#fab').addEventListener('click', () => panelEl.classList.toggle('hidden'));
  $('#btn-enable').addEventListener('click', () => {
    cfg.enabled = !cfg.enabled;
    syncHostAndCss();
    syncHudFromCfg();
    soundstage.syncFromCfg();
    saveCfg();
  });
  $('#btn-replay').addEventListener('click', () => {
    panelEl.classList.add('hidden');
    playSplashOverlay();
  });
  $('#btn-pulse').addEventListener('click', () => {
    triggerResonancePulse();
    void soundstage.playVoice('pulse');
  });
  $('#btn-bgm-toggle').addEventListener('click', () => {
    cfg.bgmEnabled = !cfg.bgmEnabled;
    syncHudFromCfg();
    soundstage.syncFromCfg();
    saveCfg();
  });
  $('#btn-bgm-next').addEventListener('click', () => {
    soundstage.nextTrack();
  });
  $('#btn-whisper').addEventListener('click', () => {
    void soundstage.playVoice('random');
  });
  shadow.querySelectorAll('#bgm-track-btns button').forEach((b) =>
    b.addEventListener('click', () => {
      cfg.bgmTrack = b.dataset.t;
      cfg.bgmEnabled = true;
      syncHudFromCfg();
      soundstage.syncFromCfg();
      saveCfg();
    })
  );
  $('#btn-boot-voice').addEventListener('click', () => {
    cfg.bootSoundMode = 'voice';
    syncHudFromCfg();
    saveCfg();
  });
  $('#btn-boot-orch').addEventListener('click', () => {
    cfg.bootSoundMode = 'orchestral';
    syncHudFromCfg();
    saveCfg();
  });
  $('#btn-boot-test').addEventListener('click', () => {
    void soundstage.playBootSound(true);
  });
  $('#r-bgm').addEventListener('input', (e) => {
    cfg.bgmVolume = Number(e.target.value) / 100;
    $('#v-bgm').textContent = `${e.target.value}%`;
    soundstage.syncFromCfg();
    saveCfg();
  });
  shadow.querySelectorAll('#preset-btns button').forEach((b) =>
    b.addEventListener('click', () => {
      cfg.preset = b.dataset.p;
      bakeLGlass();
      syncHostAndCss();
      syncHudFromCfg();
      saveCfg();
    })
  );
  $('#m-underlay').addEventListener('click', () => {
    cfg.renderMode = 'underlay';
    syncShellMetrics();
    syncHostAndCss();
    syncHudFromCfg();
    saveCfg();
  });
  $('#m-hologram').addEventListener('click', () => {
    cfg.renderMode = 'hologram';
    syncShellMetrics();
    syncHostAndCss();
    syncHudFromCfg();
    saveCfg();
  });
  $('#m-fps').addEventListener('click', () => {
    cfg.fpsCap = cfg.fpsCap >= 55 ? 30 : 60;
    syncHudFromCfg();
    saveCfg();
  });
  $('#r-op').addEventListener('input', (e) => {
    cfg.bgOpacity = Number(e.target.value) / 100;
    $('#v-op').textContent = `${e.target.value}%`;
    syncHostAndCss();
    saveCfg();
  });
  $('#r-calm').addEventListener('input', (e) => {
    cfg.calmDim = Number(e.target.value) / 100;
    $('#v-calm').textContent = `${e.target.value}%`;
    saveCfg();
  });
  $('#r-pup').addEventListener('input', (e) => {
    cfg.puppetAmp = Number(e.target.value) / 100;
    $('#v-pup').textContent = `${e.target.value}%`;
    saveCfg();
  });
  $('#r-blur').addEventListener('input', (e) => {
    cfg.glassBlurPx = Number(e.target.value);
    $('#v-blur').textContent = `${e.target.value}px`;
    bakeLGlass();
    saveCfg();
  });
  $('#r-pet').addEventListener('input', (e) => {
    cfg.chibiPetSize = Number(e.target.value);
    $('#v-pet').textContent = `${e.target.value}px`;
    chibiPet.syncFromCfg();
    saveCfg();
  });
  $('#c-pet').addEventListener('change', (e) => {
    cfg.chibiPetEnabled = e.target.checked;
    chibiPet.syncFromCfg();
    saveCfg();
  });
  $('#c-agent').addEventListener('change', (e) => { cfg.agentReactivity = e.target.checked; saveCfg(); });
  $('#c-voice').addEventListener('change', (e) => { cfg.agentVoiceEnabled = e.target.checked; saveCfg(); });
  $('#c-avatar').addEventListener('change', (e) => { cfg.avatarOrnament = e.target.checked; syncHostAndCss(); saveCfg(); });
  $('#c-bfly').addEventListener('change', (e) => { cfg.composerButterfly = e.target.checked; syncHostAndCss(); saveCfg(); });
  $('#c-title').addEventListener('change', (e) => { cfg.transparentTitlebar = e.target.checked; syncTitlebar(false); saveCfg(); });
  $('#c-boot').addEventListener('change', (e) => { cfg.bootSoundEnabled = e.target.checked; saveCfg(); });

  const onHotkey = (e) => {
    if (e.altKey && e.shiftKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      panelEl.classList.toggle('hidden');
    } else if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'v') {
      e.preventDefault();
      void soundstage.playVoice('random');
    }
  };
  window.addEventListener('keydown', onHotkey);

  // ===== 11.5. Mochi-Chibi Shorekeeper Interactive Companion Pet (v4.2) =====
  const chibiPet = (() => {
    const wrap = $('#chibi-wrap');
    const cCanvas = $('#chibi-canvas');
    const bubbleEl = $('#chibi-bubble');
    const cCtx = cCanvas?.getContext('2d');
    const data = window.__SHOREKEEPER_CHIBI_PET__;

    if (!wrap || !cCanvas || !cCtx || !data) {
      return { syncFromCfg: () => {}, destroy: () => {} };
    }

    const imgs = { states: {}, joints: {}, butterfly: null };
    let ready = false;
    let alive = true;
    let raf = 0;

    const loadImg = (uri) =>
      new Promise((res) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = uri;
      });

    Promise.all([
      ...Object.entries(data.states || {}).map(async ([k, u]) => (imgs.states[k] = await loadImg(u))),
      ...Object.entries(data.joints || {}).map(async ([k, u]) => (imgs.joints[k] = await loadImg(u))),
      loadImg(data.butterfly).then((im) => (imgs.butterfly = im)),
    ]).then(() => {
      ready = true;
      syncFromCfg();
    });

    let petState = 'idle'; // idle | thinking | happy | sleep
    let stateUntil = 0;
    let lastInteract = performance.now() / 1000;
    let bounceAt = -10;
    let nextBlink = performance.now() / 1000 + 3.2;
    let blinkUntil = 0;
    let dragTilt = 0;
    let smoothLook = 0;
    let mouseClientX = window.innerWidth * 0.7;
    let dragging = false;
    let dragMoved = false;
    let dragStartX = 0, dragStartY = 0;
    let startLeft = 0, startTop = 0;
    let lastPtrX = 0;
    let bubbleTimer = 0;
    let customPos = false;
    const miniSparks = [];

    const showBubble = (txt, sec = 3.6) => {
      if (!bubbleEl || !txt) return;
      clearTimeout(bubbleTimer);
      bubbleEl.textContent = txt;
      bubbleEl.classList.add('show');
      bubbleTimer = setTimeout(() => bubbleEl.classList.remove('show'), Math.round(sec * 1000));
    };

    const spawnBurst = (n = 10) => {
      const sz = cfg.chibiPetSize ?? 168;
      const cx = (sz + 44) * 0.5;
      const cy = (sz + 32) * 0.48;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 28 + Math.random() * 52;
        miniSparks.push({
          x: cx + Math.cos(a) * 12,
          y: cy + Math.sin(a) * 12,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 32,
          age: 0,
          life: 0.9 + Math.random() * 0.65,
          size: 3 + Math.random() * 4.5,
          gold: i % 2 === 1,
          bf: i % 3 === 0,
        });
      }
    };

    const resizeCanvas = () => {
      const sz = Math.max(100, Math.min(260, cfg.chibiPetSize ?? 168));
      const cw = sz + 44;
      const ch = sz + 32;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cCanvas.style.width = `${cw}px`;
      cCanvas.style.height = `${ch}px`;
      cCanvas.width = Math.round(cw * dpr);
      cCanvas.height = Math.round(ch * dpr);
      cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const syncFromCfg = () => {
      resizeCanvas();
      const show = Boolean(cfg.enabled && cfg.chibiPetEnabled && ready);
      wrap.classList.toggle('hidden', !show);
    };
    window.__AGY_SK_SYNC_PET__ = syncFromCfg;

    window.__AGY_SK_PET_AI_EVENT__ = (st) => {
      const now = performance.now() / 1000;
      lastInteract = now;
      if (st === 'thinking') {
        petState = 'thinking';
        stateUntil = now + 180;
        showBubble('？泰缇斯解析中…', 3.4);
      } else if (st === 'complete') {
        petState = 'happy';
        stateUntil = now + 3.6;
        bounceAt = now;
        spawnBurst(12);
        showBubble('回答已显现 ✦', 3.6);
      } else if (petState === 'thinking') {
        petState = 'idle';
        stateUntil = 0;
      }
    };

    const onGlobalMove = (e) => {
      mouseClientX = e.clientX;
      if (!dragging) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) dragMoved = true;
      if (dragMoved) {
        const vx = e.clientX - lastPtrX;
        lastPtrX = e.clientX;
        dragTilt = Math.max(-22, Math.min(22, dragTilt * 0.7 + vx * 0.9));
        const nx = Math.max(-16, Math.min(window.innerWidth - wrap.offsetWidth + 16, startLeft + dx));
        const ny = Math.max(8, Math.min(window.innerHeight - wrap.offsetHeight + 12, startTop + dy));
        wrap.style.left = `${nx}px`;
        wrap.style.top = `${ny}px`;
        wrap.style.right = 'auto';
        wrap.style.bottom = 'auto';
        customPos = true;
      }
    };

    const onGlobalUp = () => {
      if (!dragging) return;
      dragging = false;
      wrap.classList.remove('dragging');
      if (!dragMoved) {
        const now = performance.now() / 1000;
        lastInteract = now;
        petState = 'happy';
        stateUntil = now + 2.8;
        bounceAt = now;
        spawnBurst(10);
        soundstage.playVoice('random').then((cap) => {
          showBubble(cap?.text || '我在这里 ✦', 4.0);
        });
      }
    };

    wrap.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      const rect = wrap.getBoundingClientRect();
      dragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      lastPtrX = e.clientX;
      startLeft = rect.left;
      startTop = rect.top;
      wrap.classList.add('dragging');
      lastInteract = performance.now() / 1000;
    });

    wrap.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      const now = performance.now() / 1000;
      lastInteract = now;
      if (petState === 'thinking') {
        petState = 'idle';
        stateUntil = 0;
        showBubble('回到你身边啦 ✦', 2.4);
      } else {
        petState = 'thinking';
        stateUntil = now + 8.0;
        showBubble('？让我看看这是什么', 3.4);
      }
    });

    window.addEventListener('pointermove', onGlobalMove, { passive: true });
    window.addEventListener('pointerup', onGlobalUp, { passive: true });

    const drawPart = (img, ox, oy, sz, pxN, pyN, deg, sx = 1, sy = 1) => {
      if (!img) return;
      const px = ox + pxN * sz;
      const py = oy + pyN * sz;
      cCtx.save();
      cCtx.translate(px, py);
      if (Math.abs(deg) > 0.01) cCtx.rotate((deg * Math.PI) / 180);
      if (sx !== 1 || sy !== 1) cCtx.scale(sx, sy);
      cCtx.translate(-px, -py);
      cCtx.drawImage(img, ox, oy, sz, sz);
      cCtx.restore();
    };

    let lastDraw = 0;
    const loop = (nowMs) => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      if (!ready || !cfg.enabled || !cfg.chibiPetEnabled || document.hidden) return;
      const minMs = cfg.fpsCap >= 55 ? 16 : 32;
      if (nowMs - lastDraw < minMs) return;
      const dt = Math.min(0.06, Math.max(0.008, (nowMs - lastDraw) / 1000));
      lastDraw = nowMs;

      const t = nowMs / 1000;
      if (!dragging) dragTilt *= 0.84;

      if (t >= nextBlink) {
        blinkUntil = t + 0.13;
        nextBlink = t + 3.0 + Math.random() * 3.5;
      }

      const rect = wrap.getBoundingClientRect();
      const tgtLook = Math.max(-1, Math.min(1, (mouseClientX - (rect.left + rect.width * 0.5)) / 360));
      smoothLook += (tgtLook - smoothLook) * 0.1;

      // Active expression state
      let st = petState;
      if (dragging) st = 'idle';
      else if (agentActive) st = 'thinking';
      else if (stateUntil > t) st = petState;
      else if (t - lastInteract > 70) st = 'sleep';
      else st = 'idle';

      const sz = cfg.chibiPetSize ?? 168;
      const cw = sz + 44;
      const ch = sz + 32;
      cCtx.clearRect(0, 0, cw, ch);

      const bob = Math.sin(t * (st === 'sleep' ? 1.5 : 2.6)) * (st === 'sleep' ? 2.5 : 4.8);
      let bounceY = 0, sqX = 1, sqY = 1;
      const bAge = t - bounceAt;
      if (bAge >= 0 && bAge < 0.7) {
        const u = bAge / 0.7;
        const env = Math.exp(-u * 4.2);
        bounceY = -Math.abs(Math.sin(u * Math.PI * 2.2)) * 18 * env;
        const sq = Math.sin(u * Math.PI * 3.0) * 0.09 * env;
        sqX = 1 - sq;
        sqY = 1 + sq;
      }

      const ox = 22;
      const oy = 18 + bob + bounceY;

      // Soft starlight floor reflection under floating chibi feet
      cCtx.save();
      const sg = cCtx.createRadialGradient(ox + sz * 0.5, ch - 12, 2, ox + sz * 0.5, ch - 12, sz * 0.24);
      sg.addColorStop(0, 'rgba(110, 231, 255, 0.32)');
      sg.addColorStop(1, 'rgba(110, 231, 255, 0)');
      cCtx.fillStyle = sg;
      cCtx.beginPath();
      cCtx.ellipse(ox + sz * 0.5, ch - 12, sz * 0.24, sz * 0.055, 0, 0, Math.PI * 2);
      cCtx.fill();
      cCtx.restore();

      cCtx.save();
      cCtx.translate(ox + sz * 0.5, oy + sz * 0.52);
      cCtx.rotate((dragTilt * Math.PI) / 180);
      cCtx.scale(sqX, sqY);
      cCtx.translate(-(ox + sz * 0.5), -(oy + sz * 0.52));

      if (st === 'idle') {
        const breath = 1 + Math.sin(t * 2.6) * 0.015;
        const vL = Math.sin(t * 2.1) * 6.0 - dragTilt * 0.45;
        const vR = Math.sin(t * 2.1 + 1.1) * 6.0 - dragTilt * 0.45;
        const legs = dragging ? Math.sin(t * 17.5) * 14.5 : Math.sin(t * 2.6 - 0.8) * 4.0;
        const head = smoothLook * 5.8 + Math.sin(t * 1.5) * 2.6;

        drawPart(imgs.joints.veil_left, ox, oy, sz, 0.22, 0.56, vL);
        drawPart(imgs.joints.veil_right, ox, oy, sz, 0.74, 0.51, vR);
        drawPart(imgs.joints.legs, ox, oy, sz, 0.51, 0.80, legs);
        drawPart(imgs.joints.body, ox, oy, sz, 0.50, 0.68, 0, 1 / breath, breath);
        drawPart(imgs.joints.head, ox, oy, sz, 0.50, 0.52, head);
        if (t < blinkUntil) {
          drawPart(imgs.joints.blink_eyes, ox, oy, sz, 0.50, 0.52, head);
        }
      } else if (st === 'thinking') {
        drawPart(imgs.states.thinking, ox, oy, sz, 0.5, 0.55, Math.sin(t * 1.8) * 2.5 + smoothLook * 3.0);
      } else if (st === 'happy') {
        const hy = -Math.abs(Math.sin(t * 6.5)) * 6.5;
        drawPart(imgs.states.happy, ox, oy + hy, sz, 0.5, 0.55, Math.sin(t * 6.5) * 4.5);
      } else {
        const nb = 1 + Math.sin(t * 1.5) * 0.018;
        drawPart(imgs.states.sleep, ox, oy, sz, 0.5, 0.62, Math.sin(t * 1.1) * 2.2, 1 / nb, nb);
      }
      cCtx.restore();

      // Independent orbiting sky-blue sticker butterfly
      if ((st === 'idle' || st === 'thinking') && imgs.butterfly) {
        const bx = ox + sz * 0.87 + Math.cos(t * 2.0) * 10;
        const by = oy + sz * 0.44 + Math.sin(t * 4.0) * 7;
        const bSz = sz * 0.21;
        const flap = 0.62 + 0.38 * Math.abs(Math.cos(t * 9.5));
        cCtx.save();
        cCtx.translate(bx, by);
        cCtx.rotate((Math.sin(t * 2.5) * 14 * Math.PI) / 180);
        cCtx.scale(flap, 1);
        cCtx.drawImage(imgs.butterfly, -bSz * 0.5, -bSz * 0.5, bSz, bSz);
        cCtx.restore();
      }

      // Sleepy floating Zzz
      if (st === 'sleep') {
        cCtx.save();
        cCtx.font = 'bold 12px "Segoe UI", sans-serif';
        for (let k = 0; k < 3; k++) {
          const cyc = (t * 0.45 + k * 0.33) % 1;
          cCtx.fillStyle = `rgba(148, 240, 255, ${(Math.sin(cyc * Math.PI) * 0.88).toFixed(3)})`;
          cCtx.fillText(k === 0 ? 'z' : 'Z', ox + sz * 0.74 + cyc * 18, oy + sz * 0.24 - cyc * 32);
        }
        cCtx.restore();
      }

      // Mini celebration sparkles & butterflies
      for (let i = miniSparks.length - 1; i >= 0; i--) {
        const sp = miniSparks[i];
        sp.age += dt;
        if (sp.age >= sp.life) { miniSparks.splice(i, 1); continue; }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy -= 14 * dt;
        sp.vx *= 0.96;
        const a = Math.sin((sp.age / sp.life) * Math.PI);
        cCtx.save();
        cCtx.globalAlpha = Math.max(0, Math.min(1, a));
        if (sp.bf && imgs.butterfly) {
          cCtx.drawImage(imgs.butterfly, sp.x - sp.size * 1.4, sp.y - sp.size * 1.4, sp.size * 2.8, sp.size * 2.8);
        } else {
          cCtx.fillStyle = sp.gold ? '#f8e09e' : '#84f2ff';
          cCtx.beginPath();
          cCtx.arc(sp.x, sp.y, sp.size * 0.65, 0, Math.PI * 2);
          cCtx.fill();
        }
        cCtx.restore();
      }
    };
    raf = requestAnimationFrame(loop);

    return {
      syncFromCfg,
      destroy: () => {
        alive = false;
        cancelAnimationFrame(raf);
        clearTimeout(bubbleTimer);
        window.removeEventListener('pointermove', onGlobalMove);
        window.removeEventListener('pointerup', onGlobalUp);
      },
    };
  })();

  // ===== 12. Streaming-Safe Observers =====
  let metricTick = 0;
  const scheduleMetrics = () => {
    if (metricTick) return;
    metricTick = setTimeout(() => {
      metricTick = 0;
      syncShellMetrics();
      if (!document.getElementById('agy-sk-hud-host') && document.body) document.body.appendChild(hudHost);
    }, 220);
  };

  const mo = new MutationObserver((muts) => {
    for (const m of muts) {
      // Skip streaming token mutations inside agent response cards (04_custom-theme-skill perf trick)
      if (m.target?.closest?.('[data-testid="agent-response"]')) continue;
      scheduleMetrics();
      break;
    }
  });
  mo.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-has-browser-hole', 'data-has-drawer-browser-hole', 'data-has-three-layer-browser-hole'],
  });

  const ro = new ResizeObserver(scheduleMetrics);
  ro.observe(document.body);

  // Staggered Win32 titlebar sync after Electron window bootstrap
  const titlebarTimers = [300, 1200, 3500].map((ms) => setTimeout(() => syncTitlebar(false), ms));

  window.__AGY_SHOREKEEPER_CLEANUP__ = () => {
    running = false;
    cancelAnimationFrame(rafId);
    clearInterval(agentPollTimer);
    clearTimeout(saveTimer);
    clearTimeout(metricTick);
    titlebarTimers.forEach(clearTimeout);
    mo.disconnect();
    ro.disconnect();
    document.removeEventListener('click', onSettingsClickCapture, true);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('keydown', onHotkey);
    activeSplashCleanup?.();
    soundstage.destroy();
    chibiPet.destroy();
    cfg.enabled = false;
    syncTitlebar(false);
    document.documentElement.removeAttribute('data-agy-sk-v4');
    document.documentElement.removeAttribute('data-agy-sk-mode');
    document.documentElement.removeAttribute('data-agy-sk-hole');
    stage.remove();
    fxCanvas.remove();
    hudHost.remove();
    styleEl.remove();
  };

  // Boot sequence
  syncShellMetrics();
  syncHostAndCss();

  puppet.loadFromBundle(window.__SHOREKEEPER_PUPPET_RIGS__).then(() => {
    bakeLGlass();
    syncShellMetrics();
    syncHostAndCss();
    const hasShell = Boolean(document.querySelector('.agy-shell'));
    statusEl.textContent = `✦ 18层拆关节 + Q版桌宠 + 12语音 · ${hasShell ? '液态毛玻璃' : '全息通透'} · v${VERSION}`;
    // Lazy-trigger BGM preload if enabled (starts cleanly after first user gesture)
    setTimeout(() => soundstage.syncFromCfg(), 900);
    if (cfg.enabled && cfg.playIntroOnStart && !sessionStorage.getItem('agy_sk_intro_played_v4')) {
      sessionStorage.setItem('agy_sk_intro_played_v4', '1');
      playSplashOverlay();
    }
  });

  return `mounted-v${VERSION}`;
})();
