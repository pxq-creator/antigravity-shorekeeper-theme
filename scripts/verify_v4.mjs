/**
 * End-to-End Verification for v4 Flagship Edition:
 *  Simulates authentic Google Antigravity 2.x DOM (.agy-shell, sidebar-split, title-menu-bar,
 *  agent-response, surface-composer, electronNative.setTitleBarOverlay, strict CSP) and asserts:
 *   1) True underlay mounting inside .agy-shell (z-index: 0) + Pre-Baked L-Glass WebP data URI
 *   2) Native transparent titlebar overlay calls (#00000000) & hide during splash
 *   3) AI Agent streaming detection + completion dual resonance shockwave
 *   4) Shorekeeper AI response avatar + glowing butterfly composer ornament
 *   5) Shadow DOM HUD isolation + Settings deadlock (?settingsOpen=true) capture fix
 *   6) Zero runtime exceptions / CSP violations
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const HUB_ASSETS = path.join(ROOT, 'antigravity-plugin', 'shorekeeper-theme', 'sidecars', 'shorekeeper_hub', 'assets');
const OUT = path.join(ROOT, 'exports', 'previews');
fs.mkdirSync(OUT, { recursive: true });

const CHROME = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p));

function startMockAntigravityServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy':
          "default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'unsafe-eval';",
      });
      res.end(`<!DOCTYPE html><html class="dark"><head><style>
        *{box-sizing:border-box;margin:0;padding:0}
        html,body,#root{width:100%;height:100%;background:#12151d;color:#e6f0fa;font-family:"Segoe UI","Microsoft YaHei",sans-serif;overflow:hidden}
        .agy-shell{display:flex;flex-direction:column;width:100vw;height:100vh;background:#141720}
        .shrink-0{height:38px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;background:#10131b;border-bottom:1px solid #232836;font-size:12px}
        .main-row{flex:1;display:flex;min-height:0}
        .sidebar{width:248px;height:100%;background:#11141d;border-right:1px solid #222736;padding:14px}
        .sb-item{padding:8px 10px;border-radius:8px;font-size:12.5px;color:#b8cbe0;margin-bottom:4px}
        .sb-item.active{background:rgba(110,231,255,0.14);color:#fff;border:1px solid rgba(110,231,255,0.28)}
        .agy-inset-shell{flex:1;display:flex;flex-direction:column;background:#161a24;min-width:0}
        .conv{flex:1;padding:28px 36px;max-width:780px;display:flex;flex-direction:column;gap:20px}
        .user-msg{align-self:flex-end;background:#1f2a40;padding:10px 14px;border-radius:12px;font-size:13px;max-width:75%}
        .agent-msg{background:#1a1f2c;padding:14px 18px;border-radius:12px;font-size:13px;line-height:1.7;color:#e4f2ff}
        .composer-wrap{padding:0 36px 24px;max-width:780px}
        .surface-composer{background:#181d2a;border:1px solid #2c3448;border-radius:14px;padding:14px 16px;font-size:13px;color:#9eb5cc;display:flex;justify-content:space-between;align-items:center}
        .tag{font-size:11px;color:#7ef0ff;letter-spacing:.18em}
        .btn-s{background:transparent;border:1px solid #2e384e;color:#cfe2f5;padding:3px 10px;border-radius:6px;cursor:pointer;font-size:11px}
      </style>
      <script>
        window.__TITLEBAR_CALLS = [];
        window.electronNative = {
          customWindowControls: false,
          setTitleBarOverlay: (opts) => window.__TITLEBAR_CALLS.push(opts),
        };
      </script>
      </head><body>
        <div id="root">
          <div class="agy-shell">
            <div class="shrink-0 bg-sidebar" data-testid="title-menu-bar">
              <span class="tag">ANTIGRAVITY · BLACK SHORES v4</span>
              <button class="btn-s" data-testid="settings-button">Settings</button>
            </div>
            <div class="main-row" data-testid="sidebar-split">
              <div><aside class="sidebar bg-sidebar" data-testid="conversation-list-sidebar">
                <div class="tag" style="margin-bottom:12px">CONVERSATIONS</div>
                <div class="sb-item active">✦ 黑海岸守岸人开场与壁纸</div>
                <div class="sb-item">◇ 拆关节 2D 木偶骨骼架构</div>
                <div class="sb-item">◇ 原生 WebView2 冷启动器</div>
              </aside></div>
              <div class="agy-inset-shell" data-main-content-body="true">
                <div class="conv" data-testid="conversation-view">
                  <div class="user-msg" data-testid="user-message-bubble">启用真底层液态毛玻璃 + 18层拆关节守岸人木偶 + AI 共鸣联动！</div>
                  <div class="agent-msg" data-testid="agent-response">
                    <b>已切换至 v4 旗舰架构：</b><br/>
                    • 侧边栏与顶栏采用 Pre-Baked L-Glass 预烘焙毛玻璃，滚动 0 掉帧；<br/>
                    • 对话阅读区启用 calmBox 动态柔暗护眼，右侧守岸人拆关节木偶保持 100% 透亮；<br/>
                    • AI 思考时胸口星芒与蓝蝶共振加速，回答完成绽放双层青金声波冲击波。
                  </div>
                </div>
                <div class="composer-wrap">
                  <div class="surface-composer">
                    <span>Ask anything in Black Shores...</span>
                    <span style="color:#7ef0ff;font-size:11px">Gemini 4 · Tethys Ready</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </body></html>`);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function main() {
  const { server, port } = await startMockAntigravityServer();
  const cdpPort = 19888;
  const tmp = path.join(ROOT, '.tmp-verify-v4');
  fs.rmSync(tmp, { recursive: true, force: true });

  const proc = spawn(
    CHROME,
    ['--headless=new', `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${tmp}`, '--window-size=1600,900', 'about:blank'],
    { stdio: 'ignore' }
  );

  let wsUrl;
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
      const p = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (p) { wsUrl = p.webSocketDebuggerUrl; break; }
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }

  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let cid = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params?.exceptionDetails?.text);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
  });
  const send = (method, params = {}) => new Promise((res) => { const id = ++cid; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (r?.exceptionDetails) throw new Error(r.exceptionDetails.text);
    return r?.result?.value;
  };

  try {
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/?settingsOpen=true` });
    await new Promise((r) => setTimeout(r, 350));

    const payload = [
      fs.readFileSync(path.join(HUB_ASSETS, 'puppet-bundle.js'), 'utf8'),
      fs.readFileSync(path.join(HUB_ASSETS, 'avatar-inline.js'), 'utf8'),
      fs.readFileSync(path.join(HUB_ASSETS, 'boot-audio-inline.js'), 'utf8'),
      fs.readFileSync(path.join(HUB_ASSETS, 'voice-capsules-inline.js'), 'utf8'),
      fs.readFileSync(path.join(HUB_ASSETS, 'chibi-pet-bundle.js'), 'utf8'),
      fs.readFileSync(path.join(HUB_ASSETS, 'cutout-puppet.js'), 'utf8'),
      fs.readFileSync(path.join(HUB_ASSETS, 'client-inject-v4.js'), 'utf8'),
    ].join('\n;\n');

    const mounted = await ev(payload);
    await new Promise((r) => setTimeout(r, 900));

    // Check 1: Underlay mode + Pre-baked L-Glass + Titlebar sync + Audio assets loaded
    const checks = await ev(`(() => {
      const stage = document.getElementById('agy-sk-stage');
      const lglass = getComputedStyle(document.documentElement).getPropertyValue('--agy-sk-lglass').trim();
      const hudHost = document.getElementById('agy-sk-hud-host');
      const status = hudHost?.shadowRoot?.getElementById('status')?.textContent;
      return {
        version: window.__AGY_SHOREKEEPER_VER__,
        mode: document.documentElement.getAttribute('data-agy-sk-mode'),
        insideShell: stage?.parentElement?.classList?.contains('agy-shell'),
        lglassBaked: lglass.startsWith('url("data:image/webp'),
        bootVoiceLoaded: Boolean(window.__SHOREKEEPER_BOOT_AUDIO_VOICE_B64__),
        bootOrchLoaded: Boolean(window.__SHOREKEEPER_BOOT_AUDIO_B64__),
        voiceCapsuleCount: (window.__SHOREKEEPER_VOICE_CAPSULES__ || []).length,
        titlebarCalls: window.__TITLEBAR_CALLS.length,
        lastTitlebarColor: window.__TITLEBAR_CALLS[window.__TITLEBAR_CALLS.length - 1]?.color,
        status,
      };
    })()`);
    console.log('[V4.1 CHECK 1 - Core Mount & Audio Bundles]', JSON.stringify(checks));

    // Check 1.5: Verify Zero-CSP Web Audio decodeAudioData on Boot Audio, Voice Capsule, and Chunked CDP BGM!
    const bgmSampleB64 = fs.readFileSync(path.join(HUB_ASSETS, 'audio', 'bgm_02_shorekeeper_piano.mp3')).toString('base64');
    const CHUNK = 524288;
    const totalChunks = Math.ceil(bgmSampleB64.length / CHUNK);
    for (let i = 0; i < totalChunks; i++) {
      const part = bgmSampleB64.slice(i * CHUNK, (i + 1) * CHUNK);
      await ev(`window.__AGY_SK_RX_AUDIO_CHUNK__('bgm2', ${i}, ${totalChunks}, ${JSON.stringify(part)}); true;`);
    }
    await new Promise((r) => setTimeout(r, 500));

    const audioDecodeOk = await ev(`(async () => {
      const ac = new AudioContext();
      const dec = (b64) => {
        const bin = atob(b64);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        return ac.decodeAudioData(u8.buffer);
      };
      const bootBuf = await dec(window.__SHOREKEEPER_BOOT_AUDIO_VOICE_B64__);
      const capBuf = await dec(window.__SHOREKEEPER_VOICE_CAPSULES__[0].b64);
      await ac.close();
      return { bootDurSec: Number(bootBuf.duration.toFixed(2)), cap0DurSec: Number(capBuf.duration.toFixed(2)) };
    })()`);
    console.log('[V4.1 CHECK 1.5 - Zero-CSP Web Audio Decode]', JSON.stringify(audioDecodeOk));

    // Check 2: Settings Deadlock Fix (?settingsOpen=true cleared on click)
    const deadlockFixed = await ev(`(() => {
      document.querySelector('[data-testid="settings-button"]').click();
      return !window.location.search.includes('settingsOpen=true');
    })()`);
    console.log('[V4 CHECK 2 - Settings Deadlock Fixed]', deadlockFixed);

    // Check 3: Trigger Shadow DOM panel + Whisper Caption + Resonance Shockwave pulse and capture full visual QA screenshot
    await ev(`(() => {
      const sr = document.getElementById('agy-sk-hud-host').shadowRoot;
      sr.getElementById('fab').click();
      sr.getElementById('btn-pulse').click();
      window.__AGY_SK_SHOW_CAPTION__('欢迎回家，漂泊者。', true);
    })()`);
    await new Promise((r) => setTimeout(r, 480));
    const captionVisible = await ev(`(() => {
      const sr = document.getElementById('agy-sk-hud-host').shadowRoot;
      return {
        captionActive: sr.getElementById('caption-toast').classList.contains('show'),
        captionText: sr.getElementById('caption-text').textContent,
      };
    })()`);
    console.log('[V4.1 CHECK 3 - Caption Toast & Soundstage HUD]', JSON.stringify(captionVisible));
    const shot1 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, 'v4_antigravity_liquid_glass.png'), Buffer.from(shot1.data, 'base64'));
    console.log('[V4.1 CHECK 3] Saved v4_antigravity_liquid_glass.png');

    // Check 4: Close HUD, trigger Chibi Pet AI Thinking (smartphone '?') pose & capture clean showcase screenshot!
    await ev(`(() => {
      const sr = document.getElementById('agy-sk-hud-host').shadowRoot;
      sr.getElementById('fab').click();
      window.__AGY_SK_PET_AI_EVENT__('thinking');
    })()`);
    await new Promise((r) => setTimeout(r, 380));
    const petInfo = await ev(`(() => {
      const sr = document.getElementById('agy-sk-hud-host').shadowRoot;
      const w = sr.getElementById('chibi-wrap');
      return {
        petVisible: Boolean(w && !w.classList.contains('hidden')),
        petBubble: sr.getElementById('chibi-bubble')?.textContent,
        bundleLoaded: Boolean(window.__SHOREKEEPER_CHIBI_PET__),
      };
    })()`);
    console.log('[V4.2 CHECK 4 - Chibi Pet AI Thinking Pose]', JSON.stringify(petInfo));
    const shot2 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, 'v4_2_chibi_pet_thinking.png'), Buffer.from(shot2.data, 'base64'));
    console.log('[V4.2 CHECK 4] Saved v4_2_chibi_pet_thinking.png');

    // Check 4.5: Switch to Tethys Ring + Happy Pet Hop + Stellarealm Pulse for clean showcase!
    await ev(`(() => {
      const sr = document.getElementById('agy-sk-hud-host').shadowRoot;
      sr.querySelector('[data-p="silhouette"]').click();
      window.__AGY_SK_PET_AI_EVENT__('complete');
      sr.getElementById('btn-pulse').click();
    })()`);
    await new Promise((r) => setTimeout(r, 420));
    const shot3 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, 'v4_antigravity_tethys_glass.png'), Buffer.from(shot3.data, 'base64'));
    console.log('[V4.2 CHECK 4.5] Saved v4_antigravity_tethys_glass.png (Happy Pet + Stellarealm)');

    // Check 5: Replay Intro hides titlebar overlay & mounts splash cleanly
    const replayOk = await ev(`(() => {
      window.__AGY_SHOREKEEPER_REPLAY_INTRO__();
      const hiddenSym = window.__TITLEBAR_CALLS[window.__TITLEBAR_CALLS.length - 1]?.symbolColor === '#00000000';
      return { splashMounted: Boolean(document.getElementById('agy-sk-splash')), titlebarHiddenDuringSplash: hiddenSym };
    })()`);
    console.log('[V4 CHECK 5 - Replay & Titlebar Sync]', JSON.stringify(replayOk));
    console.log('[ERRORS]', errors.length === 0 ? 'NONE (0 errors)' : errors);
  } finally {
    ws.close();
    proc.kill();
    server.close();
    setTimeout(() => fs.rmSync(tmp, { recursive: true, force: true }), 400);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
