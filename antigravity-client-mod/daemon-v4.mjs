/**
 * Google Antigravity Shorekeeper Theme Daemon v4.1
 *
 * Features:
 *  - Auto-discovers dynamic CDP port from `%APPDATA%\Antigravity\DevToolsActivePort` (fallback 9229/9222)
 *  - Persistent CDP target sessions with `Page.addScriptToEvaluateOnNewDocument` (survives Ctrl+R reload!)
 *  - Bidirectional `Runtime.addBinding('__agyShorekeeperSave')` syncing settings to local JSON
 *  - Zero-CSP On-Demand BGM Streaming over CDP (`__agyShorekeeperAudioReq` -> chunked Base64 push ->
 *    in-memory Web Audio `decodeAudioData` with ZERO HTTP/media-src/connect-src CSP exposure!)
 *  - Single Audio-Master Window coordination (prevents double-playing BGM across multiple windows)
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VERSION = '4.2.0';

function ensureLoopbackNoProxy() {
  const existing = String(process.env.NO_PROXY || process.env.no_proxy || '');
  const extras = ['127.0.0.1', 'localhost', '::1'];
  const parts = existing.split(',').map((s) => s.trim()).filter(Boolean);
  for (const e of extras) {
    if (!parts.includes(e)) parts.push(e);
  }
  process.env.NO_PROXY = parts.join(',');
  process.env.no_proxy = process.env.NO_PROXY;
}

export function getConfigDir() {
  const dir = path.join(os.homedir(), '.gemini', 'config', 'shorekeeper-theme');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function getConfigPath() {
  return path.join(getConfigDir(), 'config.json');
}

export const DEFAULT_CONFIG = {
  enabled: true,
  preset: 'ide',
  renderMode: 'underlay',
  playIntroOnStart: false,
  bgOpacity: 0.92,
  dimScrim: 0.34,
  glassBlurPx: 18,
  calmDim: 0.42,
  puppetAmp: 1.15,
  butterflies: 9,
  particles: 72,
  fpsCap: 30,
  agentReactivity: true,
  avatarOrnament: true,
  composerButterfly: true,
  transparentTitlebar: true,
  // v4.1 Black Shores Soundstage (Soaring Boot + 3-Track BGM + 12 Shorekeeper Voice Capsules)
  bootSoundEnabled: true,
  bootSoundMode: 'voice', // 'voice' (欢迎回家原声+高昂编曲) | 'orchestral' (纯高昂管弦)
  bootSoundVolume: 0.82,
  bgmEnabled: true,
  bgmTrack: 'playlist', // 'playlist' (音乐1↔2轮播) | 'bgm1' (泰缇斯之底) | 'bgm2' (漂泊的终点) | 'bgm3' (黑海岸夜海独白4min)
  bgmVolume: 0.34,
  agentVoiceEnabled: true, // AI开始/完成时轻声互动语音（含冷却防打扰）
  voiceVolume: 0.82,
  // v4.2 Mochi-Chibi Shorekeeper Companion Pet
  chibiPetEnabled: true,
  chibiPetSize: 168,
};

export function readUserConfig() {
  try {
    const raw = fs.readFileSync(getConfigPath(), 'utf8');
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function writeUserConfig(patch) {
  const next = { ...readUserConfig(), ...patch };
  fs.writeFileSync(getConfigPath(), JSON.stringify(next, null, 2), 'utf8');
  return next;
}

function discoverCdpPorts() {
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const candidates = [
    path.join(appData, 'Antigravity', 'DevToolsActivePort'),
    path.join(appData, 'Antigravity - Insiders', 'DevToolsActivePort'),
  ];

  const found = [];
  for (const file of candidates) {
    try {
      if (!fs.existsSync(file)) continue;
      const st = fs.statSync(file);
      const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/);
      const port = parseInt(lines[0], 10);
      if (Number.isFinite(port) && port > 0 && port < 65536) {
        found.push({ port, mtime: st.mtimeMs, source: file });
      }
    } catch {}
  }

  found.sort((a, b) => b.mtime - a.mtime);
  const ports = found.map((f) => f.port);
  for (const fallback of [9229, 9222]) {
    if (!ports.includes(fallback)) ports.push(fallback);
  }
  return ports;
}

function resolveFirstPath(assetRoot, relCandidates) {
  for (const rel of relCandidates) {
    const full = path.resolve(assetRoot, rel);
    if (fs.existsSync(full)) return full;
  }
  return null;
}

function loadStaticBundleSources(assetRoot) {
  const readReq = (relCandidates) => {
    const p = resolveFirstPath(assetRoot, relCandidates);
    if (!p) throw new Error(`Missing required asset: ${relCandidates.join(' or ')}`);
    return fs.readFileSync(p, 'utf8');
  };
  const readOpt = (relCandidates) => {
    const p = resolveFirstPath(assetRoot, relCandidates);
    return p ? fs.readFileSync(p, 'utf8') : '';
  };

  const puppetBundle = readReq(['standalone/puppet-bundle.js', 'assets/puppet-bundle.js', '../standalone/puppet-bundle.js']);
  const cutoutEngine = readReq(['standalone/cutout-puppet.js', 'assets/cutout-puppet.js', '../standalone/cutout-puppet.js']);
  const avatarInline = readReq(['antigravity-client-mod/avatar-inline.js', 'assets/avatar-inline.js', './avatar-inline.js']);
  const bootAudioInline = readOpt(['antigravity-client-mod/boot-audio-inline.js', 'assets/boot-audio-inline.js', './boot-audio-inline.js']);
  const voiceCapsulesInline = readOpt(['antigravity-client-mod/voice-capsules-inline.js', 'assets/voice-capsules-inline.js', './voice-capsules-inline.js']);
  const chibiPetBundle = readOpt(['antigravity-client-mod/chibi-pet-bundle.js', 'assets/chibi-pet-bundle.js', './chibi-pet-bundle.js']);
  const injectCode = readReq(['antigravity-client-mod/client-inject-v4.js', 'assets/client-inject-v4.js', './client-inject-v4.js']);

  const bgmPaths = {
    bgm1: resolveFirstPath(assetRoot, ['antigravity-client-mod/audio/bgm_01_tethys_vocal.mp3', 'assets/audio/bgm_01_tethys_vocal.mp3', './audio/bgm_01_tethys_vocal.mp3']),
    bgm2: resolveFirstPath(assetRoot, ['antigravity-client-mod/audio/bgm_02_shorekeeper_piano.mp3', 'assets/audio/bgm_02_shorekeeper_piano.mp3', './audio/bgm_02_shorekeeper_piano.mp3']),
    bgm3: resolveFirstPath(assetRoot, ['antigravity-client-mod/audio/bgm_03_seaside_voice.mp3', 'assets/audio/bgm_03_seaside_voice.mp3', './audio/bgm_03_seaside_voice.mp3']),
  };

  return { puppetBundle, cutoutEngine, avatarInline, bootAudioInline, voiceCapsulesInline, chibiPetBundle, injectCode, bgmPaths };
}

class PageSession {
  constructor(pageId, wsUrl, title, onBinding, log) {
    this.pageId = pageId;
    this.wsUrl = wsUrl;
    this.title = title;
    this.onBinding = onBinding;
    this.log = log;
    this.ws = null;
    this.id = 0;
    this.pending = new Map();
    this.alive = false;
  }

  connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      const timer = setTimeout(() => {
        try { ws.close(); } catch {}
        reject(new Error('WS connect timeout'));
      }, 6000);

      ws.addEventListener('open', () => {
        clearTimeout(timer);
        this.alive = true;
        resolve();
      });
      ws.addEventListener('error', (err) => {
        clearTimeout(timer);
        this.alive = false;
        reject(err);
      });
      ws.addEventListener('close', () => {
        this.alive = false;
        for (const { rej } of this.pending.values()) rej(new Error('WS closed'));
        this.pending.clear();
      });
      ws.addEventListener('message', (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.id && this.pending.has(msg.id)) {
            const { res, rej } = this.pending.get(msg.id);
            this.pending.delete(msg.id);
            if (msg.error) rej(new Error(msg.error.message));
            else res(msg.result);
          } else if (msg.method === 'Runtime.bindingCalled') {
            this.onBinding(msg.params?.name, msg.params?.payload || '', this);
          }
        } catch {}
      });
    });
  }

  send(method, params = {}) {
    if (!this.alive || !this.ws) return Promise.reject(new Error('Session closed'));
    const id = ++this.id;
    return new Promise((res, rej) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          rej(new Error(`CDP timeout: ${method}`));
        }
      }, 15000);
      this.pending.set(id, {
        res: (v) => { clearTimeout(timer); res(v); },
        rej: (e) => { clearTimeout(timer); rej(e); },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.alive = false;
    try { this.ws?.close(); } catch {}
  }
}

export function createShorekeeperDaemon({ assetRoot = path.resolve(__dirname, '..'), logFile = null, onStatus = null, exitOnDisconnect = false } = {}) {
  ensureLoopbackNoProxy();

  const log = (msg) => {
    const line = `[${new Date().toLocaleTimeString()}] ${msg}`;
    if (logFile) {
      try { fs.appendFileSync(logFile, line + '\n', 'utf8'); } catch {}
    }
    try { console.log('[shorekeeper-v4]', line); } catch {}
  };

  if (logFile) {
    try { fs.writeFileSync(logFile, '', 'utf8'); } catch {}
  }

  const sources = loadStaticBundleSources(assetRoot);
  const bgmB64Cache = new Map(); // trackId -> base64 string (lazy loaded)
  const sessions = new Map(); // page.id -> PageSession
  let audioMasterId = null;
  let activePort = null;
  let everConnected = false;
  let missCount = 0;
  let stopped = false;
  let pollTimer = null;

  const getTrackB64 = (trackId) => {
    if (bgmB64Cache.has(trackId)) return bgmB64Cache.get(trackId);
    const p = sources.bgmPaths[trackId];
    if (!p || !fs.existsSync(p)) return null;
    const b64 = fs.readFileSync(p).toString('base64');
    bgmB64Cache.set(trackId, b64);
    return b64;
  };

  const pushTrackChunks = async (sess, trackId) => {
    if (!sess || !sess.alive) return;
    const b64 = getTrackB64(trackId);
    if (!b64) {
      log(`Requested BGM track "${trackId}" not found on disk.`);
      return;
    }
    const CHUNK = 262144; // 256 KB per CDP frame -> zero IPC stall
    const total = Math.ceil(b64.length / CHUNK);
    log(`Streaming zero-CSP BGM "${trackId}" (${Math.round(b64.length / 1024)} KB, ${total} chunks) -> "${sess.title}"`);
    for (let i = 0; i < total; i++) {
      if (!sess.alive) return;
      const part = b64.slice(i * CHUNK, (i + 1) * CHUNK);
      try {
        await sess.send('Runtime.evaluate', {
          expression: `window.__AGY_SK_RX_AUDIO_CHUNK__?.(${JSON.stringify(trackId)}, ${i}, ${total}, ${JSON.stringify(part)}); true;`,
          returnByValue: true,
        });
      } catch (err) {
        log(`BGM chunk ${i}/${total} failed: ${err.message}`);
        return;
      }
    }
  };

  const syncAudioMasters = async () => {
    if (audioMasterId && !sessions.get(audioMasterId)?.alive) {
      audioMasterId = null;
    }
    if (!audioMasterId && sessions.size > 0) {
      audioMasterId = sessions.keys().next().value;
    }
    for (const [id, sess] of sessions.entries()) {
      if (!sess.alive) continue;
      try {
        await sess.send('Runtime.evaluate', {
          expression: `window.__AGY_SHOREKEEPER_SET_AUDIO_MASTER__?.(${id === audioMasterId}); true;`,
          returnByValue: true,
        });
      } catch {}
    }
  };

  const buildPayload = (cfg, isAudioMaster) => [
    `window.__AGY_SK_INITIAL_CONFIG__ = ${JSON.stringify(cfg)};`,
    `window.__AGY_SK_IS_AUDIO_MASTER__ = ${Boolean(isAudioMaster)};`,
    sources.puppetBundle,
    sources.avatarInline,
    sources.bootAudioInline,
    sources.voiceCapsulesInline,
    sources.chibiPetBundle,
    sources.cutoutEngine,
    sources.injectCode,
  ].join('\n;\n');

  const emitStatus = () => {
    const st = {
      version: VERSION,
      connected: sessions.size > 0,
      cdpPort: activePort,
      windowCount: sessions.size,
      windows: [...sessions.values()].map((s) => s.title),
      bgmAvailable: {
        bgm1: Boolean(sources.bgmPaths.bgm1),
        bgm2: Boolean(sources.bgmPaths.bgm2),
        bgm3: Boolean(sources.bgmPaths.bgm3),
      },
      config: readUserConfig(),
    };
    onStatus?.(st);
    return st;
  };

  const broadcastConfig = async (nextCfg, skipSession = null) => {
    const expr = `window.__AGY_SHOREKEEPER_APPLY_CONFIG__?.(${JSON.stringify(nextCfg)}); true;`;
    for (const sess of sessions.values()) {
      if (!sess.alive || sess === skipSession) continue;
      try {
        await sess.send('Runtime.evaluate', { expression: expr, returnByValue: true });
      } catch {}
    }
  };

  const handleBinding = (name, payload, sourceSession) => {
    if (name === '__agyShorekeeperSave') {
      try {
        const parsed = JSON.parse(payload || '{}');
        const next = writeUserConfig(parsed);
        log(`Saved config (${next.preset} / ${next.renderMode} / bgm=${next.bgmEnabled ? next.bgmTrack : 'off'})`);
        void broadcastConfig(next, sourceSession);
        emitStatus();
      } catch {}
    } else if (name === '__agyShorekeeperAudioReq') {
      const trackId = String(payload || '').trim();
      if (trackId === 'bgm1' || trackId === 'bgm2' || trackId === 'bgm3') {
        void pushTrackChunks(sourceSession, trackId);
      }
    } else if (name === '__agyShorekeeperPetState') {
      // Relay live Antigravity AI state ('idle' | 'thinking' | 'complete') to Windows Native ShorekeeperPet.exe
      try {
        const st = String(payload || 'idle').trim();
        fs.writeFileSync(
          path.join(getConfigDir(), 'pet-state.json'),
          JSON.stringify({ state: st, ts: Date.now() }),
          'utf8'
        );
      } catch {}
    }
  };

  const attachTarget = async (page) => {
    const sess = new PageSession(page.id, page.webSocketDebuggerUrl, page.title || page.id, handleBinding, log);
    try {
      await sess.connect();
      await sess.send('Page.enable');
      await sess.send('Runtime.enable');
      await sess.send('Runtime.addBinding', { name: '__agyShorekeeperSave' });
      await sess.send('Runtime.addBinding', { name: '__agyShorekeeperAudioReq' });
      await sess.send('Runtime.addBinding', { name: '__agyShorekeeperPetState' });

      if (!audioMasterId || !sessions.get(audioMasterId)?.alive) {
        audioMasterId = page.id;
      }
      const isMaster = page.id === audioMasterId;

      const currentCfg = readUserConfig();
      const payload = buildPayload(currentCfg, isMaster);

      // Register auto-injection on reloads (Ctrl+R) and navigations
      await sess.send('Page.addScriptToEvaluateOnNewDocument', { source: payload });

      const check = await sess.send('Runtime.evaluate', {
        expression: `window.__AGY_SHOREKEEPER_VER__ === "${VERSION}" && Boolean(document.getElementById("agy-sk-stage"))`,
        returnByValue: true,
      });

      if (check?.result?.value !== true) {
        const res = await sess.send('Runtime.evaluate', { expression: payload, returnByValue: true });
        log(`Injected v${VERSION} into "${page.title || page.id}" (audioMaster=${isMaster}) -> ${res?.result?.value}`);
      } else {
        await sess.send('Runtime.evaluate', {
          expression: `window.__AGY_SHOREKEEPER_SET_AUDIO_MASTER__?.(${isMaster}); window.__AGY_SHOREKEEPER_APPLY_CONFIG__?.(${JSON.stringify(currentCfg)}); true;`,
          returnByValue: true,
        });
        log(`Attached to already-active v${VERSION} window "${page.title || page.id}"`);
      }

      sessions.set(page.id, sess);
      emitStatus();
    } catch (err) {
      sess.close();
      log(`Attach retry pending for "${page.title || page.id}": ${err.message}`);
    }
  };

  const tick = async () => {
    if (stopped) return;

    let prunedMaster = false;
    for (const [id, sess] of sessions.entries()) {
      if (!sess.alive) {
        sessions.delete(id);
        if (id === audioMasterId) prunedMaster = true;
      }
    }
    if (prunedMaster) await syncAudioMasters();

    const ports = discoverCdpPorts();
    let targets = null;
    let hitPort = null;

    for (const port of ports) {
      try {
        const res = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(1200) });
        if (!res.ok) continue;
        const list = await res.json();
        if (Array.isArray(list)) {
          targets = list;
          hitPort = port;
          break;
        }
      } catch {}
    }

    if (!targets) {
      activePort = null;
      missCount++;
      emitStatus();
      if (exitOnDisconnect && everConnected && missCount >= 8) {
        log('Antigravity closed. Exiting standalone daemon cleanly.');
        stop();
        process.exit(0);
      }
      return;
    }

    everConnected = true;
    missCount = 0;
    activePort = hitPort;

    const pages = targets.filter(
      (t) =>
        t.type === 'page' &&
        t.webSocketDebuggerUrl &&
        !String(t.url || '').startsWith('devtools://') &&
        !String(t.url || '').startsWith('chrome-extension://')
    );

    for (const page of pages) {
      const existing = sessions.get(page.id);
      if (existing && existing.alive) continue;
      await attachTarget(page);
    }

    emitStatus();
  };

  const start = () => {
    log(`Shorekeeper Daemon v${VERSION} started (DevToolsActivePort + Zero-CSP Audio Bridge)...`);
    void tick();
    pollTimer = setInterval(() => void tick(), 2000);
  };

  const stop = () => {
    stopped = true;
    clearInterval(pollTimer);
    for (const s of sessions.values()) s.close();
    sessions.clear();
  };

  const updateConfig = async (patch) => {
    const next = writeUserConfig(patch);
    await broadcastConfig(next, null);
    emitStatus();
    return next;
  };

  const replayIntro = async () => {
    let triggered = 0;
    for (const sess of sessions.values()) {
      if (!sess.alive) continue;
      try {
        await sess.send('Runtime.evaluate', {
          expression: 'window.__AGY_SHOREKEEPER_REPLAY_INTRO__?.(); true;',
          returnByValue: true,
        });
        triggered++;
      } catch {}
    }
    return triggered;
  };

  const previewBootSound = async () => {
    const sess = sessions.get(audioMasterId) || [...sessions.values()].find((s) => s.alive);
    if (!sess) return 0;
    try {
      await sess.send('Runtime.evaluate', {
        expression: 'window.__AGY_SHOREKEEPER_PREVIEW_BOOT__?.(); true;',
        returnByValue: true,
      });
      return 1;
    } catch {
      return 0;
    }
  };

  const nextBgmTrack = async () => {
    const sess = sessions.get(audioMasterId) || [...sessions.values()].find((s) => s.alive);
    if (!sess) return 0;
    try {
      await sess.send('Runtime.evaluate', {
        expression: 'window.__AGY_SHOREKEEPER_NEXT_BGM__?.(); true;',
        returnByValue: true,
      });
      return 1;
    } catch {
      return 0;
    }
  };

  const playVoiceCapsule = async (idOrRole = 'random') => {
    const sess = sessions.get(audioMasterId) || [...sessions.values()].find((s) => s.alive);
    if (!sess) return 0;
    try {
      await sess.send('Runtime.evaluate', {
        expression: `window.__AGY_SHOREKEEPER_PLAY_VOICE__?.(${JSON.stringify(idOrRole)}); true;`,
        returnByValue: true,
      });
      return 1;
    } catch {
      return 0;
    }
  };

  return { start, stop, tick, updateConfig, replayIntro, previewBootSound, nextBgmTrack, playVoiceCapsule, getStatus: emitStatus };
}

// Standalone CLI execution
const isMain = (() => {
  try {
    return Boolean(process.argv[1]) && fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isMain) {
  const pidPath = path.join(getConfigDir(), 'daemon.pid');
  try {
    if (fs.existsSync(pidPath)) {
      const oldPid = parseInt(fs.readFileSync(pidPath, 'utf8').trim(), 10);
      if (oldPid && oldPid !== process.pid) {
        try { process.kill(oldPid); } catch {}
      }
    }
    fs.writeFileSync(pidPath, String(process.pid), 'utf8');
  } catch {}

  const daemon = createShorekeeperDaemon({
    assetRoot: path.resolve(__dirname, '..'),
    logFile: path.join(__dirname, 'daemon-v4.log'),
    exitOnDisconnect: !process.argv.includes('--stay-alive'),
  });
  daemon.start();

  const cleanup = () => {
    daemon.stop();
    try { fs.unlinkSync(pidPath); } catch {}
    process.exit(0);
  };
  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
}
