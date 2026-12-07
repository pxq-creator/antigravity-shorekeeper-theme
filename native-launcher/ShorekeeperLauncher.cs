using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace ShorekeeperLauncher
{
    internal static class Native
    {
        public static readonly IntPtr DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2 = new IntPtr(-4);
        public const int DWMWA_EXTENDED_FRAME_BOUNDS = 9;
        public const int DWMWA_USE_IMMERSIVE_DARK_MODE = 20;
        public const int DWMWA_WINDOW_CORNER_PREFERENCE = 33;
        public const int DWMWA_BORDER_COLOR = 34;
        public const int DWMWCP_DONOTROUND = 1;
        public const int DWMWCP_ROUND = 2;

        public static readonly IntPtr HWND_TOP = new IntPtr(0);
        public static readonly IntPtr HWND_NOTOPMOST = new IntPtr(-2);
        public const uint SWP_NOSIZE = 0x0001;
        public const uint SWP_NOMOVE = 0x0002;
        public const uint SWP_NOACTIVATE = 0x0010;
        public const uint SWP_SHOWWINDOW = 0x0040;
        public const int WM_NCLBUTTONDOWN = 0x00A1;
        public const int HTCAPTION = 0x0002;
        public const int SW_RESTORE = 9;

        [StructLayout(LayoutKind.Sequential)]
        public struct RECT { public int Left, Top, Right, Bottom; }

        [StructLayout(LayoutKind.Sequential)]
        public struct POINT { public int X, Y; }

        public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

        [DllImport("user32.dll")]
        public static extern bool SetProcessDpiAwarenessContext(IntPtr value);

        [DllImport("user32.dll")]
        public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

        [DllImport("user32.dll")]
        public static extern bool IsWindowVisible(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern bool IsIconic(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern bool IsZoomed(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);

        [DllImport("user32.dll")]
        public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);

        [DllImport("user32.dll")]
        public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

        [DllImport("user32.dll")]
        public static extern bool SetForegroundWindow(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

        [DllImport("user32.dll")]
        public static extern bool ReleaseCapture();

        [DllImport("user32.dll")]
        public static extern IntPtr SendMessage(IntPtr hWnd, int msg, int wParam, int lParam);

        [DllImport("user32.dll")]
        public static extern IntPtr MonitorFromPoint(POINT pt, uint dwFlags);

        [DllImport("shcore.dll")]
        public static extern int GetDpiForMonitor(IntPtr hmonitor, int dpiType, out uint dpiX, out uint dpiY);

        [DllImport("dwmapi.dll")]
        public static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

        [DllImport("dwmapi.dll")]
        public static extern int DwmGetWindowAttribute(IntPtr hwnd, int attr, out RECT pvAttribute, int cbAttribute);
    }

    internal sealed class SplashForm : Form
    {
        private readonly string _appDir;
        private readonly string _projectRoot;
        private readonly string _agyExe;
        private readonly bool _previewOnly;
        private readonly string[] _forwardArgs;

        private WebView2 _webView;
        private bool _isEdgeToEdge;
        private bool _fadingIn;
        private bool _fadingOut;
        private bool _launched;
        private bool _revealRequested;
        private IntPtr _agHwnd = IntPtr.Zero;

        private readonly Stopwatch _fadeWatch = new Stopwatch();
        private readonly Stopwatch _revealWaitWatch = new Stopwatch();
        private readonly Stopwatch _targetSettledWatch = new Stopwatch();
        private readonly System.Windows.Forms.Timer _animTimer = new System.Windows.Forms.Timer();
        private readonly System.Windows.Forms.Timer _watchTimer = new System.Windows.Forms.Timer();
        private readonly System.Windows.Forms.Timer _readyFallbackTimer = new System.Windows.Forms.Timer();
        private readonly System.Windows.Forms.Timer _failsafeTimer = new System.Windows.Forms.Timer();

        public SplashForm(bool previewOnly, string[] forwardArgs)
        {
            _previewOnly = previewOnly;
            _forwardArgs = forwardArgs ?? new string[0];
            _appDir = AppDomain.CurrentDomain.BaseDirectory;
            _projectRoot = Directory.GetParent(_appDir.TrimEnd('\\')).FullName;
            _agyExe = ResolveAntigravityExe();

            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.Manual;
            BackColor = Color.FromArgb(3, 6, 16);
            TopMost = true;
            ShowInTaskbar = true;
            DoubleBuffered = true;
            Opacity = 0.0;
            Text = "Antigravity · 黑海岸守岸人";

            try
            {
                string ico = Path.Combine(_appDir, "antigravity.ico");
                if (File.Exists(ico)) Icon = new Icon(ico);
            }
            catch { }

            Rectangle bounds = ResolveTargetBounds(out _isEdgeToEdge);
            Bounds = bounds;

            _webView = new WebView2
            {
                Dock = DockStyle.Fill,
                DefaultBackgroundColor = Color.FromArgb(3, 6, 16),
            };
            Controls.Add(_webView);

            _animTimer.Interval = 15;
            _animTimer.Tick += OnAnimTick;

            _watchTimer.Interval = 120;
            _watchTimer.Tick += OnWatchTick;

            _readyFallbackTimer.Interval = 700;
            _readyFallbackTimer.Tick += (s, e) => { _readyFallbackTimer.Stop(); BeginFadeIn(); };

            _failsafeTimer.Interval = 9500;
            _failsafeTimer.Tick += (s, e) => { _failsafeTimer.Stop(); BeginFadeOut(); };

            Load += OnFormLoad;
        }

        protected override CreateParams CreateParams
        {
            get
            {
                CreateParams cp = base.CreateParams;
                cp.ClassStyle |= 0x00020000; // CS_DROPSHADOW
                return cp;
            }
        }

        private void ApplyWin11Chrome()
        {
            try
            {
                int dark = 1;
                Native.DwmSetWindowAttribute(Handle, Native.DWMWA_USE_IMMERSIVE_DARK_MODE, ref dark, sizeof(int));
                int corner = _isEdgeToEdge ? Native.DWMWCP_DONOTROUND : Native.DWMWCP_ROUND;
                Native.DwmSetWindowAttribute(Handle, Native.DWMWA_WINDOW_CORNER_PREFERENCE, ref corner, sizeof(int));
                int borderColor = 0x003A2A18; // Subtle deep cyan-indigo border (BGR)
                Native.DwmSetWindowAttribute(Handle, Native.DWMWA_BORDER_COLOR, ref borderColor, sizeof(int));
            }
            catch { }
        }

        private async void OnFormLoad(object sender, EventArgs e)
        {
            ApplyWin11Chrome();
            _readyFallbackTimer.Start();
            _failsafeTimer.Start();

            try
            {
                string userData = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "ShorekeeperLauncher",
                    "WebView2"
                );
                Directory.CreateDirectory(userData);

                var opts = new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required");
                var env = await CoreWebView2Environment.CreateAsync(null, userData, opts);
                await _webView.EnsureCoreWebView2Async(env);

                var core = _webView.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.IsZoomControlEnabled = false;
                core.SetVirtualHostNameToFolderMapping(
                    "shorekeeper.local",
                    _appDir,
                    CoreWebView2HostResourceAccessKind.Allow
                );
                core.WebMessageReceived += OnWebMessage;
                core.Navigate("https://shorekeeper.local/splash-host.html");
            }
            catch
            {
                // If WebView2 runtime unavailable, still launch Antigravity cleanly
                LaunchAntigravityAndDaemon();
                Close();
            }
        }

        private void OnWebMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            string msg = "";
            try { msg = e.TryGetWebMessageAsString(); } catch { return; }

            if (msg == "ready")
            {
                _readyFallbackTimer.Stop();
                BeginFadeIn();
            }
            else if (msg == "launch")
            {
                LaunchAntigravityAndDaemon();
            }
            else if (msg == "reveal")
            {
                _revealRequested = true;
                if (!_revealWaitWatch.IsRunning) _revealWaitWatch.Start();
                if (_previewOnly) BeginFadeOut();
                else CheckHandoff();
            }
            else if (msg == "drag")
            {
                Native.ReleaseCapture();
                Native.SendMessage(Handle, Native.WM_NCLBUTTONDOWN, Native.HTCAPTION, 0);
            }
        }

        private void BeginFadeIn()
        {
            if (_fadingIn || _fadingOut || Opacity >= 0.99) return;
            _fadingIn = true;
            _fadeWatch.Restart();
            _animTimer.Start();
        }

        private void BeginFadeOut()
        {
            if (_fadingOut) return;
            _fadingIn = false;
            _fadingOut = true;
            _watchTimer.Stop();
            _fadeWatch.Restart();
            _animTimer.Start();
        }

        private void OnAnimTick(object sender, EventArgs e)
        {
            if (_fadingIn)
            {
                double p = Math.Min(1.0, _fadeWatch.ElapsedMilliseconds / 220.0);
                double eased = 1.0 - Math.Pow(1.0 - p, 3.0);
                Opacity = eased;
                if (p >= 1.0)
                {
                    Opacity = 1.0;
                    _fadingIn = false;
                    _animTimer.Stop();
                }
            }
            else if (_fadingOut)
            {
                double p = Math.Min(1.0, _fadeWatch.ElapsedMilliseconds / 380.0);
                double eased = -(Math.Cos(Math.PI * p) - 1.0) / 2.0;
                Opacity = Math.Max(0.0, 1.0 - eased);
                if (p >= 1.0)
                {
                    _animTimer.Stop();
                    TopMost = false;
                    if (_agHwnd != IntPtr.Zero)
                    {
                        try
                        {
                            if (Native.IsIconic(_agHwnd)) Native.ShowWindow(_agHwnd, Native.SW_RESTORE);
                            Native.SetForegroundWindow(_agHwnd);
                        }
                        catch { }
                    }
                    Close();
                }
            }
        }

        private static bool IsDevToolsPortReachable()
        {
            try
            {
                string portFile = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
                    "Antigravity",
                    "DevToolsActivePort"
                );
                if (!File.Exists(portFile)) return false;
                string[] lines = File.ReadAllLines(portFile);
                int port;
                if (lines.Length == 0 || !int.TryParse(lines[0].Trim(), out port) || port <= 0) return false;
                var req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + port + "/json/version");
                req.Timeout = 450;
                req.Proxy = null;
                using (var resp = (HttpWebResponse)req.GetResponse())
                {
                    return resp.StatusCode == HttpStatusCode.OK;
                }
            }
            catch
            {
                return false;
            }
        }

        private void LaunchAntigravityAndDaemon()
        {
            if (_launched || _previewOnly) return;
            _launched = true;

            if (!string.IsNullOrEmpty(_agyExe) && File.Exists(_agyExe))
            {
                try
                {
                    // If Antigravity is idling in tray WITHOUT active CDP port, clean it up so --remote-debugging-port=0 takes effect
                    bool cdpUp = IsDevToolsPortReachable();
                    if (!cdpUp)
                    {
                        var procs = Process.GetProcessesByName("Antigravity");
                        if (procs.Length > 0)
                        {
                            foreach (var p in procs)
                            {
                                try { p.Kill(); } catch { }
                            }
                            Thread.Sleep(500);
                        }
                    }

                    string args = "--remote-debugging-port=0 --remote-debugging-address=127.0.0.1";
                    if (_forwardArgs.Length > 0)
                    {
                        foreach (string a in _forwardArgs)
                        {
                            if (a.StartsWith("--remote-debugging", StringComparison.OrdinalIgnoreCase)) continue;
                            args += " " + (a.Contains(" ") ? "\"" + a + "\"" : a);
                        }
                    }

                    Process.Start(new ProcessStartInfo
                    {
                        FileName = _agyExe,
                        Arguments = args,
                        UseShellExecute = false,
                        WorkingDirectory = Path.GetDirectoryName(_agyExe),
                    });
                }
                catch { }
            }

            // Also ensure v4 daemon is running (handles theme injection even before native plugin sidecar boots)
            try
            {
                string daemonPath = Path.Combine(_projectRoot, "antigravity-client-mod", "daemon-v4.mjs");
                if (!File.Exists(daemonPath))
                {
                    daemonPath = Path.Combine(
                        Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
                        ".gemini", "config", "plugins", "shorekeeper-theme",
                        "sidecars", "shorekeeper_hub", "daemon-v4.mjs"
                    );
                }
                if (File.Exists(daemonPath))
                {
                    Process.Start(new ProcessStartInfo
                    {
                        FileName = "node.exe",
                        Arguments = "\"" + daemonPath + "\"",
                        UseShellExecute = false,
                        CreateNoWindow = true,
                        WindowStyle = ProcessWindowStyle.Hidden,
                        WorkingDirectory = Path.GetDirectoryName(daemonPath),
                    });
                }
            }
            catch { }

            _watchTimer.Start();
        }

        private void OnWatchTick(object sender, EventArgs e)
        {
            IntPtr found = FindAntigravityMainWindow();
            if (found != IntPtr.Zero && _agHwnd == IntPtr.Zero)
            {
                _agHwnd = found;
                _targetSettledWatch.Restart();
                // Seat Antigravity cleanly in normal z-band directly behind our TopMost splash
                // (NEVER pass our TopMost Handle as hWndInsertAfter, which infects TopMost!)
                PlaceWindowInNormalBand(_agHwnd);
            }
            if (_revealRequested) CheckHandoff();
        }

        private void CheckHandoff()
        {
            if (_fadingOut) return;
            if (_agHwnd != IntPtr.Zero && _targetSettledWatch.ElapsedMilliseconds >= 180)
            {
                BeginFadeOut();
            }
            else if (_revealWaitWatch.ElapsedMilliseconds >= 2200)
            {
                BeginFadeOut();
            }
        }

        private static void PlaceWindowInNormalBand(IntPtr hwnd)
        {
            try
            {
                Native.SetWindowPos(hwnd, Native.HWND_NOTOPMOST, 0, 0, 0, 0, Native.SWP_NOMOVE | Native.SWP_NOSIZE | Native.SWP_NOACTIVATE);
                Native.SetWindowPos(hwnd, Native.HWND_TOP, 0, 0, 0, 0, Native.SWP_NOMOVE | Native.SWP_NOSIZE | Native.SWP_NOACTIVATE | Native.SWP_SHOWWINDOW);
            }
            catch { }
        }

        private IntPtr FindAntigravityMainWindow()
        {
            var pids = new HashSet<uint>();
            foreach (var p in Process.GetProcessesByName("Antigravity"))
            {
                pids.Add((uint)p.Id);
            }
            if (pids.Count == 0) return IntPtr.Zero;

            IntPtr best = IntPtr.Zero;
            long bestArea = 0;
            Native.EnumWindows((hWnd, lp) =>
            {
                if (hWnd == Handle || !Native.IsWindowVisible(hWnd)) return true;
                uint pid;
                Native.GetWindowThreadProcessId(hWnd, out pid);
                if (!pids.Contains(pid)) return true;
                Native.RECT r;
                if (!Native.GetWindowRect(hWnd, out r)) return true;
                long area = (long)(r.Right - r.Left) * (r.Bottom - r.Top);
                if (area > 200000 && area > bestArea)
                {
                    bestArea = area;
                    best = hWnd;
                }
                return true;
            }, IntPtr.Zero);
            return best;
        }

        private static string ResolveAntigravityExe()
        {
            string localApp = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string[] candidates =
            {
                Path.Combine(localApp, "Programs", "Antigravity", "Antigravity.exe"),
                Path.Combine(localApp, "Programs", "Google Antigravity", "Antigravity.exe"),
                @"C:\Program Files\Antigravity\Antigravity.exe",
            };
            foreach (string c in candidates)
            {
                if (File.Exists(c)) return c;
            }
            return "";
        }

        private Rectangle ResolveTargetBounds(out bool edgeToEdge)
        {
            edgeToEdge = false;
            // 1) If an Antigravity window already exists, match its exact bounds
            IntPtr live = FindAntigravityMainWindow();
            if (live != IntPtr.Zero)
            {
                if (Native.IsZoomed(live))
                {
                    edgeToEdge = true;
                    return Screen.FromHandle(live).WorkingArea;
                }
                Native.RECT r;
                if (Native.DwmGetWindowAttribute(live, Native.DWMWA_EXTENDED_FRAME_BOUNDS, out r, Marshal.SizeOf(typeof(Native.RECT))) == 0)
                {
                    return new Rectangle(r.Left, r.Top, r.Right - r.Left, r.Bottom - r.Top);
                }
            }

            // 2) Cold boot: read Electron %APPDATA%\Antigravity\window_state.json (96-DPI DIPs -> physical pixels)
            try
            {
                string wsPath = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
                    "Antigravity",
                    "window_state.json"
                );
                if (File.Exists(wsPath))
                {
                    var ser = new JavaScriptSerializer();
                    var map = ser.Deserialize<Dictionary<string, object>>(File.ReadAllText(wsPath));
                    if (map != null && map.ContainsKey("width") && map.ContainsKey("height"))
                    {
                        bool isMax = map.ContainsKey("isMaximized") && Convert.ToBoolean(map["isMaximized"]);
                        bool isFull = map.ContainsKey("isFullScreen") && Convert.ToBoolean(map["isFullScreen"]);
                        int dx = map.ContainsKey("x") ? Convert.ToInt32(map["x"]) : 120;
                        int dy = map.ContainsKey("y") ? Convert.ToInt32(map["y"]) : 80;
                        int dw = Convert.ToInt32(map["width"]);
                        int dh = Convert.ToInt32(map["height"]);

                        IntPtr hMon = Native.MonitorFromPoint(new Native.POINT { X = dx + 10, Y = dy + 10 }, 2);
                        uint dpiX = 96, dpiY = 96;
                        try { Native.GetDpiForMonitor(hMon, 0, out dpiX, out dpiY); } catch { }
                        double scale = dpiX / 96.0;

                        int px = (int)Math.Round(dx * scale);
                        int py = (int)Math.Round(dy * scale);
                        int pw = (int)Math.Round(dw * scale);
                        int ph = (int)Math.Round(dh * scale);

                        Screen scr = Screen.FromPoint(new Point(px + 20, py + 20));
                        if (isFull) { edgeToEdge = true; return scr.Bounds; }
                        if (isMax) { edgeToEdge = true; return scr.WorkingArea; }

                        // Clamp inside visible working area if secondary monitor was detached
                        Rectangle wa = scr.WorkingArea;
                        pw = Math.Min(pw, wa.Width);
                        ph = Math.Min(ph, wa.Height);
                        if (px + pw < wa.Left + 80 || px > wa.Right - 80) px = wa.Left + (wa.Width - pw) / 2;
                        if (py + ph < wa.Top + 80 || py > wa.Bottom - 80) py = wa.Top + (wa.Height - ph) / 2;
                        return new Rectangle(px, py, pw, ph);
                    }
                }
            }
            catch { }

            // 3) Fallback centered 16:9 hero window
            Rectangle pwa = Screen.PrimaryScreen.WorkingArea;
            int fw = Math.Min(1380, (int)(pwa.Width * 0.82));
            int fh = (int)(fw * 9.0 / 16.0);
            return new Rectangle(pwa.Left + (pwa.Width - fw) / 2, pwa.Top + (pwa.Height - fh) / 2, fw, fh);
        }
    }

    internal static class Program
    {
        [STAThread]
        private static void Main(string[] args)
        {
            try { Native.SetProcessDpiAwarenessContext(Native.DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2); } catch { }

            bool preview = false;
            var forward = new List<string>();
            foreach (string a in args)
            {
                if (string.Equals(a, "--preview", StringComparison.OrdinalIgnoreCase)) preview = true;
                else forward.Add(a);
            }

            Mutex mutex = null;
            if (!preview)
            {
                bool created;
                mutex = new Mutex(true, @"Local\AntigravityShorekeeperLauncher_v4", out created);
                if (!created) return;
            }

            try
            {
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new SplashForm(preview, forward.ToArray()));
            }
            finally
            {
                if (mutex != null)
                {
                    try { mutex.ReleaseMutex(); mutex.Dispose(); } catch { }
                }
            }
        }
    }
}
