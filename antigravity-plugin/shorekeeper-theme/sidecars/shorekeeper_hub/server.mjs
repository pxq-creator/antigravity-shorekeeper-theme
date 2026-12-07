/**
 * Native Antigravity Plugin Sidecar Entrypoint — Shorekeeper Hub v4.1
 *
 * Automatically launched and supervised by Google Antigravity ("restart_policy": "always").
 *  - Runs the v4.1 DevToolsActivePort CDP daemon (18-joint cutout puppet + Liquid Glass + Zero-CSP Audio Bridge)
 *  - Serves a sleek Black Shores control center UI inside Antigravity's native Aux Pane
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createShorekeeperDaemon } from './daemon-v4.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// EPIPE guard for Windows stdio pipes
for (const stream of [process.stdout, process.stderr]) {
  stream?.on?.('error', (err) => {
    if (err?.code !== 'EPIPE') throw err;
  });
}

const daemon = createShorekeeperDaemon({
  assetRoot: __dirname,
  logFile: path.join(__dirname, 'plugin-sidecar.log'),
  exitOnDisconnect: false,
});
daemon.start();

function buildAuxPaneHtml() {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>黑海岸 · 守岸人 v4.2</title>
<style>
  :root {
    --sk-bg: #070d1c;
    --sk-card: rgba(12, 23, 46, 0.78);
    --sk-border: rgba(126, 240, 255, 0.24);
    --sk-cyan: #7ef0ff;
    --sk-gold: #ebd29b;
    --sk-text: #eaf6ff;
    --sk-muted: rgba(200, 224, 248, 0.7);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: radial-gradient(circle at 80% 10%, #102447 0%, var(--sk-bg) 65%);
    color: var(--sk-text);
    font-family: "Segoe UI", "Microsoft YaHei", system-ui, sans-serif;
    font-size: 13px;
    padding: 16px;
    min-height: 100vh;
  }
  .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
  .title { font-size: 16px; font-weight: 600; color: #f0faff; }
  .sub { font-size: 10.5px; letter-spacing: 0.22em; color: var(--sk-cyan); margin-top: 2px; }
  .pill {
    font-size: 11px; padding: 4px 10px; border-radius: 999px;
    border: 1px solid var(--sk-border); background: rgba(110, 231, 255, 0.12); color: var(--sk-cyan);
  }
  .pill.warn { color: var(--sk-gold); border-color: rgba(235, 210, 155, 0.35); background: rgba(235, 210, 155, 0.1); }
  .card {
    background: var(--sk-card); border: 1px solid var(--sk-border);
    border-radius: 12px; padding: 13px 14px; margin-bottom: 12px;
  }
  .label { font-size: 11px; color: var(--sk-muted); margin-bottom: 8px; letter-spacing: 0.05em; }
  .row { display: flex; gap: 7px; flex-wrap: wrap; }
  button {
    flex: 1; min-width: 78px; padding: 7px 9px; border-radius: 8px;
    border: 1px solid rgba(126, 240, 255, 0.25); background: rgba(15, 31, 62, 0.72);
    color: #e8f7ff; font-size: 11.5px; cursor: pointer; transition: all .18s ease;
  }
  button:hover { border-color: rgba(126, 240, 255, 0.7); background: rgba(24, 52, 98, 0.85); }
  button.active { background: rgba(110, 231, 255, 0.26); border-color: #7ef0ff; color: #fff; }
  button.gold { border-color: rgba(235, 210, 155, 0.4); color: #f6e4bc; }
  button.gold:hover { background: rgba(235, 210, 155, 0.16); border-color: var(--sk-gold); }
  label.rng { display: block; margin-bottom: 10px; }
  label.rng span { display: flex; justify-content: space-between; margin-bottom: 4px; font-size: 12px; }
  label.rng em { font-style: normal; color: var(--sk-cyan); font-family: Consolas, monospace; }
  input[type="range"] { width: 100%; accent-color: #6ee7ff; }
  .checks { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 12px; }
  .checks label { display: flex; align-items: center; gap: 6px; cursor: pointer; }
  .hint { font-size: 11px; color: var(--sk-muted); line-height: 1.65; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="title">✦ 黑海岸 · 守岸人</div>
      <div class="sub">SHOREKEEPER THEME HUB v4.2</div>
    </div>
    <span class="pill" id="conn-pill">检测中...</span>
  </div>

  <div class="card">
    <div class="label">快捷控制</div>
    <div class="row">
      <button id="btn-enable">● 主题已开启</button>
      <button id="btn-replay">▶ 重播开场动画</button>
      <button id="btn-whisper" class="gold">✦ 听守岸人轻语</button>
      <button id="btn-desktop-pet" class="gold">🐾 召唤桌面桌宠</button>
    </div>
  </div>

  <div class="card">
    <div class="label">♪ 黑海岸音律与守岸人语音台（零 CSP 直出 · 自动压低 BGM）</div>
    <div class="row" style="margin-bottom:8px;">
      <button id="btn-bgm">♪ BGM 播放中</button>
      <button id="btn-next">⏭ 切换曲目</button>
      <button id="btn-boot-test" class="gold">♪ 试听开机音</button>
    </div>
    <div class="row" id="tracks" style="margin-bottom:8px;">
      <button data-t="playlist">双曲轮播</button>
      <button data-t="bgm1">泰缇斯之底(人声)</button>
      <button data-t="bgm2">漂泊的终点(钢琴)</button>
      <button data-t="bgm3">夜海4分钟独白</button>
    </div>
    <div class="row" style="margin-bottom:10px;">
      <button id="b-voice">开机音：欢迎回家原声+高昂管弦</button>
      <button id="b-orch">开机音：纯高昂管弦</button>
    </div>
    <label class="rng"><span>背景音乐音量 <em id="v-bgm">34%</em></span><input id="r-bgm" type="range" min="0" max="100" /></label>
    <div class="label" style="margin-top:4px;">快捷点播守岸人语录</div>
    <div class="row" id="quick-quotes">
      <button class="gold" data-q="welcome">欢迎回家</button>
      <button class="gold" data-q="blackshores">我们的黑海岸</button>
      <button class="gold" data-q="butterfly">蝴蝶破茧</button>
      <button class="gold" data-q="accept_task">承载你的需要</button>
      <button class="gold" data-q="give_all">都给你希望有用</button>
      <button class="gold" data-q="oath">以我为誓</button>
    </div>
  </div>

  <div class="card">
    <div class="label">拆关节 2D 木偶壁纸预设（每套 6 关节 · 背景零扭曲）</div>
    <div class="row" id="presets">
      <button data-p="ide">IDE 留白版</button>
      <button data-p="silhouette">泰缇斯星环</button>
      <button data-p="splash">对称双翼</button>
    </div>
  </div>

  <div class="card">
    <div class="label">液态毛玻璃与性能护盾</div>
    <div class="row" style="margin-bottom:10px;">
      <button id="m-underlay">真底层液态毛玻璃</button>
      <button id="m-hologram">全息通透模式</button>
      <button id="m-fps">30 FPS 节能</button>
    </div>
    <label class="rng"><span>壁纸可见度 <em id="v-op">92%</em></span><input id="r-op" type="range" min="15" max="100" /></label>
    <label class="rng"><span>对话区护眼退让 <em id="v-calm">42%</em></span><input id="r-calm" type="range" min="0" max="80" /></label>
    <label class="rng"><span>拆关节木偶幅度 <em id="v-pup">115%</em></span><input id="r-pup" type="range" min="0" max="180" /></label>
    <label class="rng"><span>预烘焙侧栏毛玻璃 <em id="v-blur">18px</em></span><input id="r-blur" type="range" min="4" max="32" /></label>
    <label class="rng"><span>客户端 Q 版桌宠尺寸 <em id="v-pet">168px</em></span><input id="r-pet" type="range" min="110" max="240" /></label>
  </div>

  <div class="card">
    <div class="label">黑海岸共鸣交互与细节彩蛋</div>
    <div class="checks">
      <label><input type="checkbox" id="c-pet" /> 守岸人 Q 版桌宠</label>
      <label><input type="checkbox" id="c-agent" /> Agent 视觉共鸣</label>
      <label><input type="checkbox" id="c-voice" /> AI 守岸人语音交互</label>
      <label><input type="checkbox" id="c-avatar" /> 守岸人 AI 头像</label>
      <label><input type="checkbox" id="c-bfly" /> 输入框蓝蝶微饰</label>
      <label><input type="checkbox" id="c-title" /> 原生透明标题栏</label>
      <label><input type="checkbox" id="c-boot" /> 重播开场带音效</label>
    </div>
  </div>

  <div class="card hint">
    提示：请通过桌面 <b>Antigravity · 黑海岸守岸人</b> 快捷方式启动，即可畅享 60fps 守岸人「欢迎回家，漂泊者」开机动画、3 轨无缝 BGM 与 AI 交互轻语；窗口内随时按 <b>Alt + Shift + S</b> 呼出浮窗，按 <b>Alt + Shift + V</b> 随机听守岸人说一句。
  </div>

<script>
  const $ = (id) => document.getElementById(id);
  let state = {};

  async function api(path, body) {
    const res = await fetch(path, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    return res.json();
  }

  function render(st) {
    state = st.config || {};
    const pill = $('conn-pill');
    if (st.connected) {
      pill.textContent = '已挂载 · ' + st.windowCount + ' 窗口';
      pill.className = 'pill';
    } else {
      pill.textContent = '等待 CDP 端口';
      pill.className = 'pill warn';
    }
    $('btn-enable').textContent = state.enabled ? '● 主题已开启' : '○ 主题已暂停';
    $('btn-enable').classList.toggle('active', Boolean(state.enabled));
    $('btn-bgm').textContent = state.bgmEnabled ? '♪ BGM 播放中' : '○ BGM 已静音';
    $('btn-bgm').classList.toggle('active', Boolean(state.bgmEnabled));
    document.querySelectorAll('#tracks button').forEach(b => b.classList.toggle('active', b.dataset.t === state.bgmTrack));
    $('b-voice').classList.toggle('active', state.bootSoundMode !== 'orchestral');
    $('b-orch').classList.toggle('active', state.bootSoundMode === 'orchestral');
    $('r-bgm').value = Math.round((state.bgmVolume ?? 0.34) * 100);
    $('v-bgm').textContent = $('r-bgm').value + '%';

    document.querySelectorAll('#presets button').forEach(b => b.classList.toggle('active', b.dataset.p === state.preset));
    $('m-underlay').classList.toggle('active', state.renderMode === 'underlay');
    $('m-hologram').classList.toggle('active', state.renderMode === 'hologram');
    $('m-fps').textContent = (state.fpsCap || 30) >= 55 ? '60 FPS 极丝滑' : '30 FPS 节能';
    $('m-fps').classList.toggle('active', (state.fpsCap || 30) >= 55);

    $('r-op').value = Math.round((state.bgOpacity ?? 0.92) * 100);
    $('v-op').textContent = $('r-op').value + '%';
    $('r-calm').value = Math.round((state.calmDim ?? 0.42) * 100);
    $('v-calm').textContent = $('r-calm').value + '%';
    $('r-pup').value = Math.round((state.puppetAmp ?? 1.15) * 100);
    $('v-pup').textContent = $('r-pup').value + '%';
    $('r-blur').value = state.glassBlurPx ?? 18;
    $('v-blur').textContent = $('r-blur').value + 'px';
    $('r-pet').value = state.chibiPetSize ?? 168;
    $('v-pet').textContent = $('r-pet').value + 'px';

    $('c-pet').checked = Boolean(state.chibiPetEnabled);
    $('c-agent').checked = Boolean(state.agentReactivity);
    $('c-voice').checked = Boolean(state.agentVoiceEnabled);
    $('c-avatar').checked = Boolean(state.avatarOrnament);
    $('c-bfly').checked = Boolean(state.composerButterfly);
    $('c-title').checked = Boolean(state.transparentTitlebar);
    $('c-boot').checked = Boolean(state.bootSoundEnabled);
  }

  async function patch(p) {
    const r = await api('/api/config', p);
    if (r.status) render(r.status);
  }

  $('btn-enable').onclick = () => patch({ enabled: !state.enabled });
  $('btn-replay').onclick = () => api('/api/replay', {});
  $('btn-whisper').onclick = () => api('/api/voice', { id: 'random' });
  $('btn-desktop-pet').onclick = () => api('/api/launch-pet', {});
  $('btn-bgm').onclick = () => patch({ bgmEnabled: !state.bgmEnabled });
  $('btn-next').onclick = () => api('/api/next-bgm', {});
  $('btn-boot-test').onclick = () => api('/api/preview-boot', {});
  document.querySelectorAll('#tracks button').forEach(b => b.onclick = () => patch({ bgmTrack: b.dataset.t, bgmEnabled: true }));
  $('b-voice').onclick = () => patch({ bootSoundMode: 'voice' });
  $('b-orch').onclick = () => patch({ bootSoundMode: 'orchestral' });
  $('r-bgm').oninput = (e) => { $('v-bgm').textContent = e.target.value + '%'; patch({ bgmVolume: Number(e.target.value)/100 }); };
  document.querySelectorAll('#quick-quotes button').forEach(b => b.onclick = () => api('/api/voice', { id: b.dataset.q }));

  document.querySelectorAll('#presets button').forEach(b => b.onclick = () => patch({ preset: b.dataset.p }));
  $('m-underlay').onclick = () => patch({ renderMode: 'underlay' });
  $('m-hologram').onclick = () => patch({ renderMode: 'hologram' });
  $('m-fps').onclick = () => patch({ fpsCap: (state.fpsCap || 30) >= 55 ? 30 : 60 });
  $('r-op').oninput = (e) => { $('v-op').textContent = e.target.value + '%'; patch({ bgOpacity: Number(e.target.value)/100 }); };
  $('r-calm').oninput = (e) => { $('v-calm').textContent = e.target.value + '%'; patch({ calmDim: Number(e.target.value)/100 }); };
  $('r-pup').oninput = (e) => { $('v-pup').textContent = e.target.value + '%'; patch({ puppetAmp: Number(e.target.value)/100 }); };
  $('r-blur').oninput = (e) => { $('v-blur').textContent = e.target.value + 'px'; patch({ glassBlurPx: Number(e.target.value) }); };
  $('r-pet').oninput = (e) => { $('v-pet').textContent = e.target.value + 'px'; patch({ chibiPetSize: Number(e.target.value) }); };
  $('c-pet').onchange = (e) => patch({ chibiPetEnabled: e.target.checked });
  $('c-agent').onchange = (e) => patch({ agentReactivity: e.target.checked });
  $('c-voice').onchange = (e) => patch({ agentVoiceEnabled: e.target.checked });
  $('c-avatar').onchange = (e) => patch({ avatarOrnament: e.target.checked });
  $('c-bfly').onchange = (e) => patch({ composerButterfly: e.target.checked });
  $('c-title').onchange = (e) => patch({ transparentTitlebar: e.target.checked });
  $('c-boot').onchange = (e) => patch({ bootSoundEnabled: e.target.checked });

  async function refresh() {
    try { render(await api('/api/status')); } catch {}
  }
  refresh();
  setInterval(refresh, 2500);
</script>
</body>
</html>`;
}

if (process.env.ANTIGRAVITY_SIDECAR_WEB_PORT && process.env.ANTIGRAVITY_SIDECAR_UI_TOKEN?.trim()) {
  const { SidecarApp } = await import('sidecar_sdk');
  const app = new SidecarApp();
  const html = buildAuxPaneHtml();

  app.page('/', () => html);
  app.api('/api/status', () => daemon.getStatus(), 'GET');
  app.api('/api/config', async (body) => {
    await daemon.updateConfig(body || {});
    return { ok: true, status: daemon.getStatus() };
  }, 'POST');
  app.api('/api/replay', async () => {
    const count = await daemon.replayIntro();
    return { ok: true, triggered: count };
  }, 'POST');
  app.api('/api/preview-boot', async () => {
    const count = await daemon.previewBootSound();
    return { ok: true, triggered: count };
  }, 'POST');
  app.api('/api/next-bgm', async () => {
    const count = await daemon.nextBgmTrack();
    return { ok: true, triggered: count };
  }, 'POST');
  app.api('/api/voice', async (body) => {
    const count = await daemon.playVoiceCapsule(body?.id || 'random');
    return { ok: true, triggered: count };
  }, 'POST');
  app.api('/api/launch-pet', () => {
    const candidates = [];
    try {
      const pathsFile = path.join(os.homedir(), '.gemini', 'config', 'shorekeeper-theme', 'paths.json');
      if (fs.existsSync(pathsFile)) {
        const meta = JSON.parse(fs.readFileSync(pathsFile, 'utf8'));
        if (meta && typeof meta.petExe === 'string' && meta.petExe.trim()) {
          candidates.push(meta.petExe.trim());
        }
      }
    } catch {}
    candidates.push(
      path.resolve(__dirname, '..', '..', '..', '..', 'desktop-pet', 'ShorekeeperPet.exe'),
      path.join(os.homedir(), '.gemini', 'config', 'plugins', 'shorekeeper-theme', 'desktop-pet', 'ShorekeeperPet.exe')
    );
    const petExe = candidates.find((p) => p && fs.existsSync(p));
    if (petExe) {
      const child = spawn(petExe, [], { cwd: path.dirname(petExe), detached: true, stdio: 'ignore' });
      child.unref();
      return { ok: true };
    }
    return { ok: false, error: 'ShorekeeperPet.exe not found. Please run install.ps1 from the release bundle.' };
  }, 'POST');

  await app.run();
}

for (const sig of ['SIGTERM', 'SIGINT']) {
  process.once(sig, () => {
    daemon.stop();
    process.exit(0);
  });
}
