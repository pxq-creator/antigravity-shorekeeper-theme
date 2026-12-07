// Wuthering Waves · Black Shores Mochi-Chibi Shorekeeper Native Windows Desktop Pet
// True 32-bit Per-Pixel Premultiplied Alpha Layered Window (WS_EX_LAYERED | WS_EX_TOPMOST)
// Features:
//   - Zero-fringe 60fps articulated 6-joint cutout animation (swaying veil tails, head-tilt gaze,
//     natural blinking, breathing dress, dangling/kicking legs, orbiting sky-blue butterfly)
//   - 4 Same-Artist States: idle, thinking (smartphone '?'), happy (curved-eye hop), sleep (nap + Zzz)
//   - Click/Pat head -> Q-elastic bounce + crystal butterfly burst + 12 real Shorekeeper voices + frosted speech bubble
//   - Drag with real velocity spring-damper tilt + kicking feet + optional taskbar edge magnetic docking
//   - Live Antigravity AI Sync via ~/.gemini/config/shorekeeper-theme/pet-state.json
//   - System Tray icon + Full Chinese Context Menu + Single-Instance Mutex

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
using System.IO;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
using System.Windows.Media;

namespace ShorekeeperPet
{
    internal static class Native
    {
        public const int WS_EX_LAYERED = 0x80000;
        public const int WS_EX_TOPMOST = 0x8;
        public const int WS_EX_TOOLWINDOW = 0x80;
        public const int WS_EX_NOACTIVATE = 0x08000000;
        public const byte AC_SRC_OVER = 0x00;
        public const byte AC_SRC_ALPHA = 0x01;
        public const int ULW_ALPHA = 0x02;

        [StructLayout(LayoutKind.Sequential)]
        public struct POINT { public int x, y; public POINT(int x, int y) { this.x = x; this.y = y; } }

        [StructLayout(LayoutKind.Sequential)]
        public struct SIZE { public int cx, cy; public SIZE(int cx, int cy) { this.cx = cx; this.cy = cy; } }

        [StructLayout(LayoutKind.Sequential, Pack = 1)]
        public struct BLENDFUNCTION
        {
            public byte BlendOp;
            public byte BlendFlags;
            public byte SourceConstantAlpha;
            public byte AlphaFormat;
        }

        [DllImport("user32.dll", SetLastError = true)]
        public static extern bool UpdateLayeredWindow(
            IntPtr hwnd, IntPtr hdcDst, ref POINT pptDst, ref SIZE psize,
            IntPtr hdcSrc, ref POINT pptSrc, int crKey, ref BLENDFUNCTION pblend, int dwFlags);

        [DllImport("user32.dll", SetLastError = true)]
        public static extern IntPtr GetDC(IntPtr hWnd);

        [DllImport("user32.dll", SetLastError = true)]
        public static extern int ReleaseDC(IntPtr hWnd, IntPtr hDC);

        [DllImport("gdi32.dll", SetLastError = true)]
        public static extern IntPtr CreateCompatibleDC(IntPtr hDC);

        [DllImport("gdi32.dll", SetLastError = true)]
        public static extern bool DeleteDC(IntPtr hdc);

        [DllImport("gdi32.dll")]
        public static extern IntPtr SelectObject(IntPtr hDC, IntPtr hObject);

        [DllImport("gdi32.dll", SetLastError = true)]
        public static extern bool DeleteObject(IntPtr hObject);

        [DllImport("user32.dll")]
        public static extern bool SetProcessDpiAwarenessContext(IntPtr dpiContext);

        [DllImport("user32.dll")]
        public static extern bool SetProcessDPIAware();
    }

    internal sealed class VoiceClip
    {
        public string Id;
        public string Role;
        public string FilePath;
        public string Text;
    }

    internal sealed class SparkParticle
    {
        public float X, Y, Vx, Vy, Age, Life, Size;
        public bool IsButterfly, IsGold;
    }

    internal sealed class PetForm : Form
    {
        private readonly string _baseDir;
        private readonly string _petStatePath;
        private readonly Random _rng = new Random();
        private readonly Stopwatch _clock = Stopwatch.StartNew();

        // Sprites (preloaded 32bpp ARGB)
        private Bitmap _stIdle, _stThinking, _stHappy, _stSleep;
        private Bitmap _jVeilL, _jVeilR, _jLegs, _jBody, _jHead, _jBlink, _propButterfly;

        // Reusable offscreen buffer for zero-GC-pressure 60fps UpdateLayeredWindow
        private Bitmap _frameBmp;
        private int _petSize = 210; // character visual size in px
        private const int PadSide = 56;
        private const int PadTop = 76; // headroom for frosted speech bubble & Zzz
        private const int PadBottom = 20;

        // Animation & physics state
        private string _forcedMode = "auto"; // auto | idle | thinking | happy | sleep
        private string _activeState = "idle";
        private double _stateUntil = 0;
        private double _lastInteractSec = 0;
        private double _nextBlinkSec = 3.2;
        private double _blinkEndSec = 0;
        private double _bounceStartSec = -10;
        private float _dragTilt = 0f;
        private float _smoothLook = 0f;
        private bool _dragging = false;
        private Point _dragMouseStart;
        private Point _dragWinStart;
        private int _lastDragX;
        private bool _movedDuringDrag = false;
        private int _clickPatCount = 0;

        // Autonomous wander & behavior toggles
        private bool _wanderEnabled = false;
        private bool _dockTaskbar = true;
        private bool _voiceEnabled = true;
        private bool _alwaysOnTop = true;
        private float _wanderDir = 1f;
        private double _wanderPauseUntil = 0;
        private float _posX, _posY;

        // Live Antigravity AI sync state
        private string _lastAiStatus = "idle";
        private DateTime _lastStateCheck = DateTime.MinValue;

        // Speech bubble & floating particles
        private string _bubbleText = "";
        private double _bubbleUntil = 0;
        private readonly List<SparkParticle> _sparks = new List<SparkParticle>();

        // Voices & native MP3 player
        private readonly List<VoiceClip> _voices = new List<VoiceClip>();
        private int _voiceIdx = 0;
        private MediaPlayer _mediaPlayer;

        // UI chrome
        private System.Windows.Forms.Timer _animTimer;
        private NotifyIcon _tray;
        private ContextMenuStrip _menu;

        public PetForm(string baseDir)
        {
            _baseDir = baseDir;
            _petStatePath = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
                ".gemini", "config", "shorekeeper-theme", "pet-state.json"
            );

            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            TopMost = true;
            StartPosition = FormStartPosition.Manual;

            LoadSprites();
            LoadVoices();
            RebuildCanvasSize(_petSize);
            PlaceInitialPosition();
            BuildMenuAndTray();

            _mediaPlayer = new MediaPlayer();
            _mediaPlayer.Volume = 0.82;

            MouseDown += OnPetMouseDown;
            MouseMove += OnPetMouseMove;
            MouseUp += OnPetMouseUp;
            MouseDoubleClick += OnPetDoubleClick;

            _animTimer = new System.Windows.Forms.Timer { Interval = 16 }; // ~60fps
            _animTimer.Tick += OnAnimTick;
            _animTimer.Start();

            // Warm greeting on startup!
            ShowBubble("欢迎回家，漂泊者 ✦", 4.6);
            TriggerBounce();
            SpawnCelebrationBurst(10);
            PlayVoiceById("welcome");
        }

        protected override CreateParams CreateParams
        {
            get
            {
                CreateParams cp = base.CreateParams;
                cp.ExStyle |= Native.WS_EX_LAYERED | Native.WS_EX_TOOLWINDOW | Native.WS_EX_NOACTIVATE;
                if (_alwaysOnTop) cp.ExStyle |= Native.WS_EX_TOPMOST;
                return cp;
            }
        }

        private Bitmap LoadPng(string rel)
        {
            string p = Path.Combine(_baseDir, "sprites", rel);
            if (!File.Exists(p)) return new Bitmap(64, 64, System.Drawing.Imaging.PixelFormat.Format32bppPArgb);
            using (var raw = new Bitmap(p))
            {
                var bmp = new Bitmap(raw.Width, raw.Height, System.Drawing.Imaging.PixelFormat.Format32bppPArgb);
                using (var g = Graphics.FromImage(bmp))
                {
                    g.CompositingMode = CompositingMode.SourceCopy;
                    g.DrawImage(raw, 0, 0, raw.Width, raw.Height);
                }
                return bmp;
            }
        }

        private void LoadSprites()
        {
            _stIdle = LoadPng("state_idle.png");
            _stThinking = LoadPng("state_thinking.png");
            _stHappy = LoadPng("state_happy.png");
            _stSleep = LoadPng("state_sleep.png");
            _jVeilL = LoadPng("joint_veil_left.png");
            _jVeilR = LoadPng("joint_veil_right.png");
            _jLegs = LoadPng("joint_legs.png");
            _jBody = LoadPng("joint_body.png");
            _jHead = LoadPng("joint_head.png");
            _jBlink = LoadPng("joint_blink_eyes.png");
            _propButterfly = LoadPng("prop_butterfly.png");
        }

        private void LoadVoices()
        {
            string vdir = Path.Combine(_baseDir, "voices");
            var catalog = new[]
            {
                new[] { "welcome", "complete", "08_welcome.mp3", "欢迎回家，漂泊者。" },
                new[] { "accept_task", "start", "01_accept_task.mp3", "明白了，我会承载你的需要。" },
                new[] { "no_problem", "start", "02_no_problem.mp3", "指令或指令以外的事，都没有问题。" },
                new[] { "for_you", "start", "03_for_you.mp3", "我将为你所用。" },
                new[] { "give_all", "complete", "04_give_all.mp3", "都给你，希望会有用。" },
                new[] { "manifested", "complete", "05_manifested.mp3", "已然显现。" },
                new[] { "oath", "pulse", "06_oath.mp3", "以我为誓。" },
                new[] { "always_by_side", "ambient", "07_always_by_side.mp3", "我会一直在你身边。" },
                new[] { "blackshores", "ambient", "09_blackshores.mp3", "回到这片土地，回到……我们的黑海岸。" },
                new[] { "butterfly", "pulse", "10_butterfly.mp3", "你以自己的频率开启了蝴蝶的茧……" },
                new[] { "nightsea", "ambient", "11_nightsea.mp3", "黑海岸的夜晚，总是如此安静。" },
                new[] { "moonlight", "ambient", "12_moonlight.mp3", "终于再次与你一同沐浴在月光下。" },
            };
            foreach (var item in catalog)
            {
                string fp = Path.Combine(vdir, item[2]);
                if (File.Exists(fp))
                {
                    _voices.Add(new VoiceClip { Id = item[0], Role = item[1], FilePath = fp, Text = item[3] });
                }
            }
        }

        private void RebuildCanvasSize(int size)
        {
            _petSize = size;
            int w = _petSize + PadSide * 2;
            int h = _petSize + PadTop + PadBottom;
            Width = w;
            Height = h;
            if (_frameBmp != null) _frameBmp.Dispose();
            _frameBmp = new Bitmap(w, h, System.Drawing.Imaging.PixelFormat.Format32bppPArgb);
        }

        private void PlaceInitialPosition()
        {
            Rectangle wa = Screen.PrimaryScreen.WorkingArea;
            _posX = wa.Right - Width - 18;
            _posY = wa.Bottom - Height + 14;
            Location = new Point((int)_posX, (int)_posY);
        }

        private void BuildMenuAndTray()
        {
            _menu = new ContextMenuStrip();
            _menu.Renderer = new ToolStripProfessionalRenderer();

            var miSpeak = new ToolStripMenuItem("✦ 听守岸人说一句");
            miSpeak.Click += (s, e) => { PlayRandomVoiceAndReact(); };

            var miMode = new ToolStripMenuItem("🎭 切换姿态");
            Action<string, string> addMode = (label, key) =>
            {
                var sub = new ToolStripMenuItem(label);
                sub.Click += (s, e) =>
                {
                    _forcedMode = key;
                    _lastInteractSec = _clock.Elapsed.TotalSeconds;
                    if (key == "thinking") ShowBubble("嗯？让我看看泰缇斯信号…", 3.5);
                    else if (key == "happy") { TriggerBounce(); SpawnCelebrationBurst(10); ShowBubble("和漂泊者在一起很开心 ✦", 3.2); }
                    else if (key == "sleep") ShowBubble("稍微小憩一会儿… Zzz", 3.0);
                    else ShowBubble("已切回自由随心模式 ✦", 2.5);
                };
                miMode.DropDownItems.Add(sub);
            };
            addMode("自动随心（含 AI 联动）", "auto");
            addMode("日常悬浮", "idle");
            addMode("掏小手机思考 ？", "thinking");
            addMode("开心弯眼小跳", "happy");
            addMode("黑海岸闭眼打盹", "sleep");

            var miSize = new ToolStripMenuItem("📏 缩放大小");
            Action<string, int> addSize = (label, sz) =>
            {
                var sub = new ToolStripMenuItem(label);
                sub.Click += (s, e) =>
                {
                    int oldBtm = Top + Height;
                    int oldCenter = Left + Width / 2;
                    RebuildCanvasSize(sz);
                    _posX = oldCenter - Width / 2;
                    _posY = oldBtm - Height;
                    ClampToScreen();
                };
                miSize.DropDownItems.Add(sub);
            };
            addSize("迷你 (160px)", 160);
            addSize("标准 (210px · 推荐)", 210);
            addSize("大只 (270px)", 270);

            var miWander = new ToolStripMenuItem("🚶 桌面自由漫步") { CheckOnClick = true, Checked = _wanderEnabled };
            miWander.CheckedChanged += (s, e) => { _wanderEnabled = miWander.Checked; };

            var miDock = new ToolStripMenuItem("🧲 贴靠任务栏边缘") { CheckOnClick = true, Checked = _dockTaskbar };
            miDock.CheckedChanged += (s, e) => { _dockTaskbar = miDock.Checked; if (_dockTaskbar) SnapToTaskbar(); };

            var miTop = new ToolStripMenuItem("📌 始终置顶") { CheckOnClick = true, Checked = _alwaysOnTop };
            miTop.CheckedChanged += (s, e) => { _alwaysOnTop = miTop.Checked; TopMost = _alwaysOnTop; };

            var miVoice = new ToolStripMenuItem("🔊 守岸人原声语音") { CheckOnClick = true, Checked = _voiceEnabled };
            miVoice.CheckedChanged += (s, e) => { _voiceEnabled = miVoice.Checked; if (!_voiceEnabled) StopVoice(); };

            var miLaunchAgy = new ToolStripMenuItem("🚀 启动 Antigravity · 黑海岸守岸人");
            miLaunchAgy.Click += (s, e) =>
            {
                try
                {
                    string launcher = Path.GetFullPath(Path.Combine(_baseDir, "..", "native-launcher", "ShorekeeperLauncher.exe"));
                    if (File.Exists(launcher)) Process.Start(new ProcessStartInfo(launcher) { UseShellExecute = true });
                }
                catch { }
            };

            var miExit = new ToolStripMenuItem("❌ 退出守岸人桌宠");
            miExit.Click += (s, e) => { Close(); };

            _menu.Items.AddRange(new ToolStripItem[] {
                miSpeak, miMode, miSize, new ToolStripSeparator(),
                miWander, miDock, miTop, miVoice, new ToolStripSeparator(),
                miLaunchAgy, miExit
            });

            _tray = new NotifyIcon
            {
                Visible = true,
                Text = "守岸人 · Q版黑海岸桌宠",
                ContextMenuStrip = _menu
            };
            string icoPath = Path.Combine(_baseDir, "shorekeeper_pet.ico");
            if (File.Exists(icoPath))
            {
                try { _tray.Icon = new Icon(icoPath); Icon = _tray.Icon; } catch { }
            }
            if (_tray.Icon == null) _tray.Icon = SystemIcons.Application;
            _tray.MouseClick += (s, e) => { if (e.Button == MouseButtons.Left) { TopMost = _alwaysOnTop; PlayRandomVoiceAndReact(); } };
        }

        private void StopVoice()
        {
            try { if (_mediaPlayer != null) _mediaPlayer.Stop(); } catch { }
        }

        private void PlayVoiceClip(VoiceClip clip)
        {
            if (clip == null) return;
            ShowBubble(clip.Text, 4.6);
            if (!_voiceEnabled) return;
            try
            {
                _mediaPlayer.Stop();
                _mediaPlayer.Open(new Uri(clip.FilePath));
                _mediaPlayer.Volume = 0.85;
                _mediaPlayer.Play();
            }
            catch { }
        }

        private void PlayVoiceById(string id)
        {
            var c = _voices.Find(v => v.Id == id);
            if (c != null) PlayVoiceClip(c);
        }

        private void PlayVoiceByRole(string role)
        {
            var pool = _voices.FindAll(v => v.Role == role);
            if (pool.Count == 0) pool = _voices;
            if (pool.Count == 0) return;
            PlayVoiceClip(pool[_rng.Next(pool.Count)]);
        }

        private void PlayRandomVoiceAndReact()
        {
            _lastInteractSec = _clock.Elapsed.TotalSeconds;
            if (_forcedMode == "auto")
            {
                _activeState = "happy";
                _stateUntil = _lastInteractSec + 2.8;
            }
            TriggerBounce();
            SpawnCelebrationBurst(12);
            if (_voices.Count > 0)
            {
                PlayVoiceClip(_voices[_voiceIdx % _voices.Count]);
                _voiceIdx = (_voiceIdx + 1) % _voices.Count;
            }
        }

        private void ShowBubble(string text, double durSec)
        {
            _bubbleText = text;
            _bubbleUntil = _clock.Elapsed.TotalSeconds + durSec;
        }

        private void TriggerBounce()
        {
            _bounceStartSec = _clock.Elapsed.TotalSeconds;
        }

        private void SpawnCelebrationBurst(int count)
        {
            float cx = Width * 0.5f;
            float cy = PadTop + _petSize * 0.45f;
            for (int i = 0; i < count; i++)
            {
                double ang = (i / (double)count) * Math.PI * 2 + _rng.NextDouble() * 0.4;
                float spd = 35f + (float)_rng.NextDouble() * 68f;
                _sparks.Add(new SparkParticle
                {
                    X = cx + (float)(Math.Cos(ang) * 16),
                    Y = cy + (float)(Math.Sin(ang) * 16),
                    Vx = (float)(Math.Cos(ang) * spd),
                    Vy = (float)(Math.Sin(ang) * spd) - 38f,
                    Age = 0f,
                    Life = 1.0f + (float)_rng.NextDouble() * 0.8f,
                    Size = 4f + (float)_rng.NextDouble() * 6f,
                    IsButterfly = i % 3 == 0,
                    IsGold = i % 2 == 1,
                });
            }
        }

        private void SnapToTaskbar()
        {
            Rectangle wa = Screen.FromControl(this).WorkingArea;
            _posY = wa.Bottom - Height + 14;
            ClampToScreen();
        }

        private void ClampToScreen()
        {
            Rectangle wa = Screen.FromControl(this).WorkingArea;
            _posX = Math.Max(wa.Left - PadSide + 12, Math.Min(wa.Right - Width + PadSide - 12, _posX));
            _posY = Math.Max(wa.Top - PadTop + 10, Math.Min(wa.Bottom - Height + 18, _posY));
            Location = new Point((int)Math.Round(_posX), (int)Math.Round(_posY));
        }

        private void OnPetMouseDown(object sender, MouseEventArgs e)
        {
            _lastInteractSec = _clock.Elapsed.TotalSeconds;
            if (e.Button == MouseButtons.Right)
            {
                _menu.Show(Cursor.Position);
                return;
            }
            if (e.Button == MouseButtons.Left)
            {
                _dragging = true;
                _movedDuringDrag = false;
                _dragMouseStart = Cursor.Position;
                _dragWinStart = Location;
                _lastDragX = Cursor.Position.X;
                Capture = true;
            }
        }

        private void OnPetMouseMove(object sender, MouseEventArgs e)
        {
            if (!_dragging) return;
            Point cur = Cursor.Position;
            int dx = cur.X - _dragMouseStart.X;
            int dy = cur.Y - _dragMouseStart.Y;
            if (Math.Abs(dx) > 5 || Math.Abs(dy) > 5) _movedDuringDrag = true;
            if (_movedDuringDrag)
            {
                int vx = cur.X - _lastDragX;
                _lastDragX = cur.X;
                _dragTilt = Math.Max(-22f, Math.Min(22f, _dragTilt * 0.72f + vx * 0.85f));
                _posX = _dragWinStart.X + dx;
                _posY = _dragWinStart.Y + dy;
                Location = new Point((int)_posX, (int)_posY);
            }
        }

        private void OnPetMouseUp(object sender, MouseEventArgs e)
        {
            if (e.Button != MouseButtons.Left) return;
            _dragging = false;
            Capture = false;
            if (!_movedDuringDrag)
            {
                // Pat / Click interaction!
                _clickPatCount++;
                PlayRandomVoiceAndReact();
            }
            else if (_dockTaskbar)
            {
                Rectangle wa = Screen.FromControl(this).WorkingArea;
                if (Math.Abs((_posY + Height) - wa.Bottom) < 85) SnapToTaskbar();
            }
        }

        private void OnPetDoubleClick(object sender, MouseEventArgs e)
        {
            if (e.Button != MouseButtons.Left) return;
            _lastInteractSec = _clock.Elapsed.TotalSeconds;
            if (_activeState == "thinking")
            {
                _activeState = "idle";
                _stateUntil = 0;
                ShowBubble("回到你身边了 ✦", 2.5);
            }
            else
            {
                _activeState = "thinking";
                _stateUntil = _lastInteractSec + 7.5;
                ShowBubble("？正在查收黑海岸消息…", 3.5);
            }
        }

        private void PollAntigravityAiState(double nowSec)
        {
            if ((DateTime.UtcNow - _lastStateCheck).TotalMilliseconds < 600) return;
            _lastStateCheck = DateTime.UtcNow;
            try
            {
                if (!File.Exists(_petStatePath)) return;
                if ((DateTime.UtcNow - File.GetLastWriteTimeUtc(_petStatePath)).TotalSeconds > 20) return;
                string txt = File.ReadAllText(_petStatePath);
                var m = Regex.Match(txt, "\"state\"\\s*:\\s*\"([a-zA-Z]+)\"");
                if (!m.Success) return;
                string aiSt = m.Groups[1].Value;
                if (aiSt != _lastAiStatus)
                {
                    _lastAiStatus = aiSt;
                    if (_forcedMode == "auto")
                    {
                        if (aiSt == "thinking")
                        {
                            _activeState = "thinking";
                            _stateUntil = nowSec + 120;
                            ShowBubble("泰缇斯运算中… ✦", 3.2);
                        }
                        else if (aiSt == "complete")
                        {
                            _activeState = "happy";
                            _stateUntil = nowSec + 3.5;
                            TriggerBounce();
                            SpawnCelebrationBurst(14);
                            ShowBubble("回答已显现 ✦", 3.6);
                        }
                        else
                        {
                            if (_activeState == "thinking") _activeState = "idle";
                        }
                    }
                }
            }
            catch { }
        }

        private void OnAnimTick(object sender, EventArgs e)
        {
            double now = _clock.Elapsed.TotalSeconds;
            float dt = 0.016f;

            PollAntigravityAiState(now);

            // Spring-damper decay on drag tilt
            if (!_dragging) _dragTilt *= 0.84f;

            // Resolve active expression state
            string state;
            if (_forcedMode != "auto")
            {
                state = _forcedMode;
            }
            else if (_dragging)
            {
                state = "idle";
            }
            else if (_stateUntil > now)
            {
                state = _activeState;
            }
            else
            {
                double idleFor = now - _lastInteractSec;
                if (idleFor > 75.0 && _lastAiStatus != "thinking")
                {
                    state = "sleep";
                }
                else
                {
                    state = "idle";
                }
            }

            // Optional autonomous taskbar wandering
            if (_wanderEnabled && !_dragging && state == "idle")
            {
                if (now > _wanderPauseUntil)
                {
                    Rectangle wa = Screen.FromControl(this).WorkingArea;
                    _posX += _wanderDir * 0.65f;
                    if (_posX < wa.Left + 24) { _wanderDir = 1f; _wanderPauseUntil = now + 2.5; }
                    else if (_posX > wa.Right - Width - 24) { _wanderDir = -1f; _wanderPauseUntil = now + 2.5; }
                    else if (_rng.NextDouble() < 0.0025) { _wanderPauseUntil = now + 3.0 + _rng.NextDouble() * 4.0; }
                    Location = new Point((int)Math.Round(_posX), (int)Math.Round(_posY));
                }
            }

            // Natural blinking timer
            if (now >= _nextBlinkSec)
            {
                _blinkEndSec = now + 0.13;
                _nextBlinkSec = now + 3.0 + _rng.NextDouble() * 3.4;
            }

            // Subtle cursor gaze tracking
            Point cur = Cursor.Position;
            float targetLook = Math.Max(-1f, Math.Min(1f, (cur.X - (Left + Width * 0.5f)) / 420f));
            _smoothLook += (targetLook - _smoothLook) * 0.09f;

            // Update floating celebration particles
            for (int i = _sparks.Count - 1; i >= 0; i--)
            {
                var p = _sparks[i];
                p.Age += dt;
                if (p.Age >= p.Life) { _sparks.RemoveAt(i); continue; }
                p.X += p.Vx * dt;
                p.Y += p.Vy * dt;
                p.Vy -= 14f * dt; // gentle antigravity lift!
                p.Vx *= 0.96f;
            }

            RenderFrame(now, state);
        }

        private void DrawPartRotated(Graphics g, Bitmap bmp, float ox, float oy, float sz, float pxNorm, float pyNorm, float deg, float sx = 1f, float sy = 1f)
        {
            if (bmp == null) return;
            var st = g.Save();
            float px = ox + pxNorm * sz;
            float py = oy + pyNorm * sz;
            g.TranslateTransform(px, py);
            if (Math.Abs(deg) > 0.01f) g.RotateTransform(deg);
            if (Math.Abs(sx - 1f) > 0.001f || Math.Abs(sy - 1f) > 0.001f) g.ScaleTransform(sx, sy);
            g.TranslateTransform(-px, -py);
            g.DrawImage(bmp, ox, oy, sz, sz);
            g.Restore(st);
        }

        private void RenderFrame(double t, string state)
        {
            using (var g = Graphics.FromImage(_frameBmp))
            {
                g.CompositingMode = CompositingMode.SourceCopy;
                g.Clear(System.Drawing.Color.Transparent);
                g.CompositingMode = CompositingMode.SourceOver;
                g.SmoothingMode = SmoothingMode.HighQuality;
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;

                // Soft Q-elastic hover bob + pat bounce physics
                float bob = (float)Math.Sin(t * (state == "sleep" ? 1.45 : 2.5)) * (state == "sleep" ? 3.5f : 6.0f);
                float bounceY = 0f, bounceSqX = 1f, bounceSqY = 1f;
                double bAge = t - _bounceStartSec;
                if (bAge >= 0 && bAge < 0.72)
                {
                    float u = (float)(bAge / 0.72);
                    float env = (float)Math.Exp(-u * 4.2);
                    bounceY = -Math.Abs((float)Math.Sin(u * Math.PI * 2.2)) * 22f * env;
                    float sq = (float)Math.Sin(u * Math.PI * 3.0) * 0.09f * env;
                    bounceSqX = 1f - sq;
                    bounceSqY = 1f + sq;
                }

                float ox = PadSide;
                float oy = PadTop + bob + bounceY;
                float sz = _petSize;

                // Subtle soft starlight ground shadow beneath her hovering feet
                float shScale = 1f - Math.Max(0f, -(bob + bounceY)) * 0.012f;
                float shW = sz * 0.44f * shScale;
                float shH = sz * 0.085f * shScale;
                using (var path = new GraphicsPath())
                {
                    path.AddEllipse(ox + sz * 0.5f - shW * 0.5f, PadTop + sz * 0.94f - shH * 0.5f, shW, shH);
                    using (var pgb = new PathGradientBrush(path))
                    {
                        pgb.CenterColor = System.Drawing.Color.FromArgb(65, 80, 180, 240);
                        pgb.SurroundColors = new[] { System.Drawing.Color.FromArgb(0, 80, 180, 240) };
                        g.FillPath(pgb, path);
                    }
                }

                var wholeSt = g.Save();
                float rootCx = ox + sz * 0.5f;
                float rootCy = oy + sz * 0.52f;
                g.TranslateTransform(rootCx, rootCy);
                g.RotateTransform(_dragTilt);
                g.ScaleTransform(bounceSqX, bounceSqY);
                g.TranslateTransform(-rootCx, -rootCy);

                if (state == "idle")
                {
                    // True 6-Joint Articulated Cutout Rig!
                    float breath = 1f + (float)Math.Sin(t * 2.5) * 0.014f;
                    float veilL = (float)Math.Sin(t * 2.1) * 5.8f - _dragTilt * 0.45f;
                    float veilR = (float)Math.Sin(t * 2.1 + 1.1) * 5.8f - _dragTilt * 0.45f;
                    float legSwing = _dragging
                        ? (float)Math.Sin(t * 17.5) * 14.0f
                        : (float)Math.Sin(t * 2.5 - 0.8) * 3.8f;
                    float headTilt = _smoothLook * 5.5f + (float)Math.Sin(t * 1.55) * 2.6f;

                    DrawPartRotated(g, _jVeilL, ox, oy, sz, 0.22f, 0.56f, veilL);
                    DrawPartRotated(g, _jVeilR, ox, oy, sz, 0.74f, 0.51f, veilR);
                    DrawPartRotated(g, _jLegs, ox, oy, sz, 0.51f, 0.80f, legSwing);
                    DrawPartRotated(g, _jBody, ox, oy, sz, 0.50f, 0.68f, 0f, 1f / breath, breath);
                    DrawPartRotated(g, _jHead, ox, oy, sz, 0.50f, 0.52f, headTilt);

                    // Natural periodic eyelid blink using aligned closed-eye patch!
                    if (t < _blinkEndSec)
                    {
                        DrawPartRotated(g, _jBlink, ox, oy, sz, 0.50f, 0.52f, headTilt);
                    }
                }
                else if (state == "thinking")
                {
                    float sway = (float)Math.Sin(t * 1.8) * 2.4f + _smoothLook * 3.0f;
                    DrawPartRotated(g, _stThinking, ox, oy, sz, 0.5f, 0.55f, sway);
                }
                else if (state == "happy")
                {
                    float hopTilt = (float)Math.Sin(t * 6.5) * 4.5f;
                    float hopY = -Math.Abs((float)Math.Sin(t * 6.5)) * 7.5f;
                    DrawPartRotated(g, _stHappy, ox, oy + hopY, sz, 0.5f, 0.55f, hopTilt);
                }
                else // sleep
                {
                    float napSway = (float)Math.Sin(t * 1.1) * 2.2f;
                    float napBreath = 1f + (float)Math.Sin(t * 1.45) * 0.018f;
                    DrawPartRotated(g, _stSleep, ox, oy, sz, 0.5f, 0.62f, napSway, 1f / napBreath, napBreath);
                }

                g.Restore(wholeSt);

                // Independent Orbiting Sky-Blue Chibi Butterfly (active in idle & thinking)
                if (state == "idle" || state == "thinking")
                {
                    float bx = ox + sz * 0.88f + (float)Math.Cos(t * 1.9) * 14f;
                    float by = oy + sz * 0.44f + (float)Math.Sin(t * 3.8) * 9f;
                    float bFlap = 0.62f + 0.38f * Math.Abs((float)Math.Cos(t * 9.2));
                    float bSz = sz * 0.21f;
                    // Soft cyan aura behind butterfly
                    using (var gp = new GraphicsPath())
                    {
                        gp.AddEllipse(bx - bSz * 0.7f, by - bSz * 0.7f, bSz * 1.4f, bSz * 1.4f);
                        using (var pgb = new PathGradientBrush(gp))
                        {
                            pgb.CenterColor = System.Drawing.Color.FromArgb(110, 126, 240, 255);
                            pgb.SurroundColors = new[] { System.Drawing.Color.FromArgb(0, 126, 240, 255) };
                            g.FillPath(pgb, gp);
                        }
                    }
                    var bst = g.Save();
                    g.TranslateTransform(bx, by);
                    g.RotateTransform((float)Math.Sin(t * 2.4) * 14f);
                    g.ScaleTransform(bFlap, 1f);
                    g.DrawImage(_propButterfly, -bSz * 0.5f, -bSz * 0.5f, bSz, bSz);
                    g.Restore(bst);
                }

                // Floating Sleepy "Zzz" bubbles in sleep state
                if (state == "sleep")
                {
                    using (var fnt = new Font("Segoe UI", 11f, FontStyle.Bold))
                    {
                        for (int k = 0; k < 3; k++)
                        {
                            float cyc = (float)((t * 0.45 + k * 0.33) % 1.0);
                            int a = (int)(Math.Sin(cyc * Math.PI) * 210);
                            float zx = ox + sz * 0.76f + cyc * 24f + (float)Math.Sin(cyc * 5 + k) * 4f;
                            float zy = oy + sz * 0.22f - cyc * 46f;
                            using (var br = new SolidBrush(System.Drawing.Color.FromArgb(a, 148, 240, 255)))
                                g.DrawString(k == 0 ? "z" : "Z", fnt, br, zx, zy);
                        }
                    }
                }

                // Floating Celebration Sparkles & Mini Butterflies
                foreach (var p in _sparks)
                {
                    float u = p.Age / p.Life;
                    int a = (int)Math.Max(0, Math.Min(255, Math.Sin(u * Math.PI) * 240));
                    var col = p.IsGold
                        ? System.Drawing.Color.FromArgb(a, 248, 224, 158)
                        : System.Drawing.Color.FromArgb(a, 130, 242, 255);
                    if (p.IsButterfly)
                    {
                        float bs = p.Size * 2.4f;
                        g.DrawImage(_propButterfly, p.X - bs * 0.5f, p.Y - bs * 0.5f, bs, bs);
                    }
                    else
                    {
                        using (var br = new SolidBrush(col))
                        {
                            // Crisp 4-point star sparkle
                            float r = p.Size;
                            PointF[] pts = {
                                new PointF(p.X, p.Y - r), new PointF(p.X + r * 0.28f, p.Y - r * 0.28f),
                                new PointF(p.X + r, p.Y), new PointF(p.X + r * 0.28f, p.Y + r * 0.28f),
                                new PointF(p.X, p.Y + r), new PointF(p.X - r * 0.28f, p.Y + r * 0.28f),
                                new PointF(p.X - r, p.Y), new PointF(p.X - r * 0.28f, p.Y - r * 0.28f),
                            };
                            g.FillPolygon(br, pts);
                        }
                    }
                }

                // Frosted Dark-Sapphire Black Shores Speech Bubble above hood
                if (!string.IsNullOrEmpty(_bubbleText) && t < _bubbleUntil)
                {
                    double rem = _bubbleUntil - t;
                    float alphaF = rem < 0.45 ? (float)(rem / 0.45) : 1f;
                    DrawSpeechBubble(g, _bubbleText, alphaF);
                }
            }

            PushLayeredBitmap();
        }

        private void DrawSpeechBubble(Graphics g, string text, float alphaF)
        {
            int aBg = (int)(228 * alphaF);
            int aBd = (int)(175 * alphaF);
            int aTx = (int)(250 * alphaF);
            using (var font = new Font("Microsoft YaHei UI", 9.5f, FontStyle.Regular))
            {
                var maxW = Width - 16;
                SizeF sz = g.MeasureString(text, font, maxW - 22);
                float bw = Math.Min(maxW, sz.Width + 24);
                float bh = Math.Min(PadTop - 10, sz.Height + 14);
                float bx = (Width - bw) * 0.5f;
                float by = Math.Max(4f, PadTop - bh - 8f);

                using (var gp = RoundedRect(bx, by, bw, bh, 12f))
                using (var bg = new SolidBrush(System.Drawing.Color.FromArgb(aBg, 8, 18, 38)))
                using (var bd = new System.Drawing.Pen(System.Drawing.Color.FromArgb(aBd, 130, 240, 255), 1.3f))
                using (var tx = new SolidBrush(System.Drawing.Color.FromArgb(aTx, 238, 250, 255)))
                {
                    g.FillPath(bg, gp);
                    g.DrawPath(bd, gp);
                    var sf = new StringFormat { Alignment = StringAlignment.Center, LineAlignment = StringAlignment.Center };
                    g.DrawString(text, font, tx, new RectangleF(bx + 8, by + 2, bw - 16, bh - 4), sf);
                }
            }
        }

        private static GraphicsPath RoundedRect(float x, float y, float w, float h, float r)
        {
            float d = r * 2;
            var p = new GraphicsPath();
            p.AddArc(x, y, d, d, 180, 90);
            p.AddArc(x + w - d, y, d, d, 270, 90);
            p.AddArc(x + w - d, y + h - d, d, d, 0, 90);
            p.AddArc(x, y + h - d, d, d, 90, 90);
            p.CloseFigure();
            return p;
        }

        private void PushLayeredBitmap()
        {
            IntPtr screenDc = Native.GetDC(IntPtr.Zero);
            IntPtr memDc = Native.CreateCompatibleDC(screenDc);
            IntPtr hBitmap = IntPtr.Zero;
            IntPtr oldBitmap = IntPtr.Zero;
            try
            {
                hBitmap = _frameBmp.GetHbitmap(System.Drawing.Color.FromArgb(0));
                oldBitmap = Native.SelectObject(memDc, hBitmap);
                var sz = new Native.SIZE(_frameBmp.Width, _frameBmp.Height);
                var srcPt = new Native.POINT(0, 0);
                var topPos = new Native.POINT(Left, Top);
                var blend = new Native.BLENDFUNCTION
                {
                    BlendOp = Native.AC_SRC_OVER,
                    BlendFlags = 0,
                    SourceConstantAlpha = 255,
                    AlphaFormat = Native.AC_SRC_ALPHA
                };
                Native.UpdateLayeredWindow(Handle, screenDc, ref topPos, ref sz, memDc, ref srcPt, 0, ref blend, Native.ULW_ALPHA);
            }
            finally
            {
                Native.ReleaseDC(IntPtr.Zero, screenDc);
                if (hBitmap != IntPtr.Zero)
                {
                    Native.SelectObject(memDc, oldBitmap);
                    Native.DeleteObject(hBitmap);
                }
                Native.DeleteDC(memDc);
            }
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                if (_animTimer != null) { _animTimer.Stop(); _animTimer.Dispose(); }
                StopVoice();
                if (_tray != null) { _tray.Visible = false; _tray.Dispose(); }
                if (_menu != null) _menu.Dispose();
                if (_frameBmp != null) _frameBmp.Dispose();
                Bitmap[] bmps = { _stIdle, _stThinking, _stHappy, _stSleep, _jVeilL, _jVeilR, _jLegs, _jBody, _jHead, _jBlink, _propButterfly };
                foreach (var b in bmps) { if (b != null) b.Dispose(); }
            }
            base.Dispose(disposing);
        }
    }

    internal static class Program
    {
        [STAThread]
        private static void Main()
        {
            try { Native.SetProcessDpiAwarenessContext(new IntPtr(-4)); }
            catch { try { Native.SetProcessDPIAware(); } catch { } }

            bool created;
            using (var mtx = new Mutex(true, "AntigravityShorekeeperChibiPetSingleton", out created))
            {
                if (!created) return; // avoid duplicate pet instances
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                string baseDir = AppDomain.CurrentDomain.BaseDirectory;
                Application.Run(new PetForm(baseDir));
            }
        }
    }
}
